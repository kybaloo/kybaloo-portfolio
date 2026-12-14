import {randomUUID} from 'node:crypto';
import {expect, test, type Page} from '@playwright/test';
import {SITE} from '../../src/lib/site';

/** Le faux Resend de scripts/e2e.mjs : un mot du sujet décide de sa réponse. */
const RESEND = process.env.RESEND_API_URL;

/** Sujet propre au test, pour retrouver ses messages parmi ceux des autres. */
const subjectFor = (answer: '' | 'REFUSE' | 'MUET' | 'LENT' = '') => `${randomUUID()} ${answer}`;

const received = async (subject: string): Promise<Record<string, unknown>[]> => {
  const messages = await (await fetch(`${RESEND}/emails`)).json();
  return messages.filter((message: {subject: string}) => message.subject === subject.trim());
};

const field = (page: Page, id: string) => page.locator(`#${id}`);
const note = (page: Page) => page.locator('[data-thread="note"] > div');
const main = (page: Page) => page.getByRole('main');

async function fill(page: Page, subject: string) {
  const values = {name: 'Ada', email: 'ada@example.com', subject, message: 'Deux\nlignes'};
  for (const [id, value] of Object.entries(values)) await field(page, id).fill(value);
  return values;
}

/** L'heure n'apparaît qu'après le montage : quand elle est là, React a la main. */
async function open(page: Page, locale = 'en') {
  await page.goto(`/${locale}/contact`);
  await expect(page.getByRole('banner').getByText(/\d\d:\d\d/)).toBeAttached();
}

/** Le plus grand écart entre la fin d'un faisceau et la ligne qu'il rejoint, en pixels. */
const threadGap = (page: Page, selector: string, edge: 'top' | 'bottom') =>
  main(page).evaluate(
    (el, [target, side]) => {
      const lines = [...el.querySelectorAll(target)].map((line) => {
        const {top, bottom} = line.getBoundingClientRect();
        return side === 'top' ? top + 1 : bottom - 1;
      });
      const svg = el.querySelector('section > svg')!;
      const gaps = [...svg.querySelectorAll<SVGPathElement>('g:last-child path')].map(
        (path, index) => {
          const end = path.getPointAtLength(path.getTotalLength()).y;
          const line = lines[Math.floor(index / 8) % lines.length]!;
          return Math.abs(end + svg.getBoundingClientRect().top - line);
        },
      );
      return Math.max(...gaps);
    },
    [selector, edge] as const,
  );

// Une adresse par test : la limite de fréquence ne les relie pas.
test.beforeEach(({page}) => page.setExtraHTTPHeaders({'x-forwarded-for': randomUUID()}));

test.describe('avec un envoi configuré', () => {
  for (const [locale, send, required, invalid] of [
    [
      'en',
      'Send message',
      [
        'Enter your name.',
        'Enter your email so I can reply.',
        'Say in a few words what it is about.',
        'Write a few words about your project.',
      ],
      'Enter a full address, like name@example.com.',
    ],
    [
      'fr',
      'Envoyer le message',
      [
        'Indiquez votre nom.',
        'Indiquez votre e-mail pour que je puisse répondre.',
        'Dites en quelques mots de quoi il s’agit.',
        'Écrivez quelques mots sur votre projet.',
      ],
      'Indiquez une adresse complète, comme nom@exemple.com.',
    ],
  ] as const) {
    test(`les erreurs sont dans la langue de la page (${locale})`, async ({page}) => {
      await open(page, locale);
      const errors = main(page).getByRole('alert');
      await page.getByRole('button', {name: send}).click();
      await expect(errors).toHaveText([...required]);
      await expect(field(page, 'name')).toBeFocused();
      await expect(field(page, 'name')).toHaveAccessibleDescription(required[0]);

      // L'erreur d'un champ part dès qu'il est bon, sans déplacer le focus.
      await page.keyboard.type('Ada');
      await expect(errors).toHaveText(required.slice(1));
      await expect(field(page, 'name')).toBeFocused();

      await field(page, 'email').fill('a@b');
      await page.keyboard.press('Enter');
      await expect(errors.first()).toHaveText(invalid);
      await expect(field(page, 'email')).toBeFocused();
    });
  }

  test('un double clic envoie un seul message, et le bouton dit qu’il envoie', async ({page}) => {
    await open(page);
    const subject = subjectFor('LENT');
    const {email} = await fill(page, subject);
    const button = main(page).getByRole('button');
    await button.dblclick();
    await expect(button).toHaveText('Sending');
    await expect(button).toBeFocused();
    await page.keyboard.press('Enter');
    await field(page, 'name').press('Enter');

    await expect(note(page)).toContainText('Message sent');
    await expect(note(page)).toHaveRole('status');
    await expect(note(page)).toBeFocused();
    await expect(note(page)).toBeInViewport();
    await expect(main(page).locator('form')).toHaveCount(0);

    const messages = await received(subject);
    expect(messages).toHaveLength(1);
    expect(messages[0]).toMatchObject({reply_to: email, to: [process.env.CONTACT_TO]});
    expect(messages[0]!.text).toContain('Deux\nlignes');
  });

  test('après un échec, le texte reste, l’adresse est là, et un second essai part', async ({
    page,
  }) => {
    await open(page);
    const refused = await fill(page, subjectFor('REFUSE'));
    await main(page).getByRole('button').click();
    await expect(note(page)).toContainText('Message not sent');
    await expect(note(page)).toHaveRole('alert');
    await expect(note(page)).toBeFocused();
    await expect(note(page).getByRole('link')).toHaveAttribute('href', `mailto:${SITE.email}`);
    for (const [id, value] of Object.entries(refused)) {
      await expect(field(page, id)).toHaveValue(value);
    }

    const subject = subjectFor();
    await field(page, 'subject').fill(subject);
    await main(page).getByRole('button').click();
    await expect(note(page)).toContainText('Message sent');
    expect(await received(subject)).toHaveLength(1);
  });

  test('un Resend muet donne un échec après 8 s, texte conservé', async ({page}) => {
    await open(page);
    const values = await fill(page, subjectFor('MUET'));
    await main(page).getByRole('button').click();
    await expect(note(page)).toContainText('Message not sent', {timeout: 12_000});
    await expect(field(page, 'message')).toHaveValue(values.message);
  });

  test('une coupure du réseau donne un échec, texte conservé', async ({page, context}) => {
    await open(page);
    const values = await fill(page, subjectFor());
    await context.setOffline(true);
    await main(page).getByRole('button').click();
    await expect(note(page)).toContainText('Message not sent');
    await expect(field(page, 'message')).toHaveValue(values.message);
  });

  test('le sixième message en dix minutes attend, et la page le dit', async ({page}) => {
    await open(page);
    const subject = subjectFor('REFUSE');
    await fill(page, subject);
    for (let i = 1; i <= 5; i++) {
      await main(page).getByRole('button').click();
      await expect.poll(async () => (await received(subject)).length).toBe(i);
      await expect(main(page).getByRole('button')).toHaveText('Send message');
    }
    await main(page).getByRole('button').click();
    await expect(note(page)).toContainText('Wait ten minutes');
    await expect(field(page, 'subject')).toHaveValue(subject);
    expect(await received(subject)).toHaveLength(5);
  });

  test('le champ piège n’est ni vu, ni lu, ni atteint au clavier', async ({page}) => {
    await open(page);
    const trap = page.locator('input[name="website"]');
    await expect(trap).toHaveAttribute('autocomplete', 'off');
    await expect(page.getByRole('textbox')).toHaveCount(4);
    await field(page, 'message').focus();
    await page.keyboard.press('Tab');
    await expect(main(page).getByRole('button')).toBeFocused();
    expect(await trap.evaluate((el) => el.matches(':focus'))).toBe(false);
  });

  for (const width of [375, 1440]) {
    test(`${width} px : les faisceaux finissent sous les champs, puis sur la réponse`, async ({
      page,
    }) => {
      await page.setViewportSize({width, height: 900});
      await open(page);
      await expect
        .poll(() => threadGap(page, '[data-slot="control-threads"]', 'bottom'))
        .toBeLessThan(1);

      await fill(page, subjectFor('REFUSE'));
      await main(page).getByRole('button').click();
      await expect(note(page)).toBeVisible();
      // Les mêmes lignes, descendues par la réponse : les faisceaux ne les suivent plus.
      await expect.poll(() => threadGap(page, '[data-thread="note"]', 'top')).toBeLessThan(1);
    });
  }

  test.describe('mouvement réduit', () => {
    test.use({contextOptions: {reducedMotion: 'reduce'}});

    test('les faisceaux rejoignent la réponse sans voyage, en un fondu de 160 ms', async ({
      page,
    }) => {
      await open(page);
      await fill(page, subjectFor('REFUSE'));
      // Toutes les positions du dernier morceau d'un fil, et les fondus demandés.
      await page.evaluate(() => {
        const seen = {paths: new Set<string>(), fades: [] as unknown[]};
        Object.assign(window, {seen});
        const tails = document.querySelector('main section > svg > g:last-child')!;
        const original = tails.animate.bind(tails);
        tails.animate = (frames, options) => {
          seen.fades.push(options);
          return original(frames, options);
        };
        new MutationObserver(() =>
          seen.paths.add(tails.firstElementChild!.getAttribute('d')!),
        ).observe(tails, {subtree: true, attributeFilter: ['d']});
      });
      await main(page).getByRole('button').click();
      await expect.poll(() => threadGap(page, '[data-thread="note"]', 'top')).toBeLessThan(1);
      const seen = await page.evaluate(() => {
        const {paths, fades} = (window as unknown as {seen: {paths: Set<string>; fades: unknown[]}})
          .seen;
        return {positions: paths.size, fades};
      });
      expect(seen.fades).toEqual([160]);
      expect(seen.positions).toBeLessThanOrEqual(2);
    });
  });

  test.describe('sans JavaScript', () => {
    test.use({javaScriptEnabled: false});

    test('les erreurs, puis l’échec, puis l’envoi reviennent avec la page', async ({page}) => {
      await page.goto('/fr/contact');
      const button = page.getByRole('button', {name: 'Envoyer le message'});
      const refused = await fill(page, subjectFor('REFUSE'));
      await field(page, 'email').fill('a@b');
      await button.click();
      await expect(main(page).getByRole('alert')).toHaveText([
        'Indiquez une adresse complète, comme nom@exemple.com.',
      ]);
      await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
      await expect(field(page, 'email')).toBeFocused();
      await expect(field(page, 'message')).toHaveValue(refused.message);

      await field(page, 'email').fill(refused.email);
      await button.click();
      await expect(note(page)).toContainText('Message non envoyé');
      await expect(note(page)).toBeFocused();
      for (const [id, value] of Object.entries(refused)) {
        await expect(field(page, id)).toHaveValue(value);
      }

      const subject = subjectFor();
      await field(page, 'subject').fill(subject);
      await button.click();
      await expect(note(page)).toContainText('Message envoyé');
      await expect(main(page).locator('form')).toHaveCount(0);
      expect(await received(subject)).toHaveLength(1);
    });
  });
});

for (const locale of ['en', 'fr']) {
  test(`sans configuration, /${locale}/contact ne montre que l’adresse @public`, async ({page}) => {
    await open(page, locale);
    await expect(main(page).locator('form, input, textarea, button')).toHaveCount(0);
    const address = main(page).getByRole('link', {name: SITE.email});
    await expect(address).toHaveAttribute('href', `mailto:${SITE.email}`);

    // Le trait qui souligne l'adresse est la suite des faisceaux.
    await expect.poll(() => threadGap(page, '[data-thread="mail"]', 'bottom')).toBeLessThan(1);

    await page.addStyleTag({content: 'html, body { overflow-x: visible !important; }'});
    for (const width of [320, 820, 1920]) {
      await page.setViewportSize({width, height: 900});
      const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect(over, `débordement à ${width} px`).toBeLessThanOrEqual(0);
      expect((await address.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }
  });
}
