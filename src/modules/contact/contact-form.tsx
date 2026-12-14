'use client';

import {clsx} from 'cn/lite';
import {useTranslations} from 'next-intl';
import {useActionState, useEffect, useRef, useState, type FormEvent} from 'react';
import {Button} from '@/components/ui/button';
import {Field, FieldError, FieldLabel} from '@/components/ui/field';
import {Input} from '@/components/ui/input';
import {Spinner} from '@/components/ui/spinner';
import {Textarea} from '@/components/ui/textarea';
import {SITE} from '@/lib/site';
import {submitContact} from './actions';
import styles from './contact.module.css';
import {
  errorOf,
  FIELDS,
  MAX_LENGTH,
  readValues,
  TRAP,
  validate,
  type ContactState,
  type ErrorCode,
  type FieldId,
} from './schema';

const IDLE: ContactState = {status: 'idle'};

const errorsOf = (state: ContactState) => (state.status === 'invalid' ? state.errors : undefined);

/** Le message n'est dit envoyé que si le serveur l'a confirmé. Sinon, le texte saisi reste. */
export function ContactForm() {
  const t = useTranslations('contact');
  const form = useRef<HTMLFormElement>(null);
  const note = useRef<HTMLDivElement>(null);

  // Sans JavaScript, le navigateur poste le formulaire et la page revient avec cette réponse.
  const [posted, post] = useActionState(submitContact, IDLE);
  const [state, setState] = useState(posted);
  const [errors, setErrors] = useState(errorsOf(posted));
  const [pending, setPending] = useState(false);

  // À chaque réponse, et non à chaque lettre : `errors` change sans elle.
  useEffect(() => {
    const first = FIELDS.find((id) => errorsOf(state)?.[id]);
    const field = first && form.current?.elements.namedItem(first);
    if (field) (field as HTMLElement).focus();
    else if (state.status !== 'idle') note.current?.focus();
  }, [state]);

  const answer = (next: ContactState) => {
    setState(next);
    setErrors(errorsOf(next));
  };

  // React saurait envoyer le formulaire seul, mais il remettrait les champs comme avant l'envoi,
  // et une coupure du réseau remplacerait la page par une erreur : le texte serait perdu.
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    const values = readValues(data);
    const invalid = validate(values);
    if (invalid) return answer({status: 'invalid', errors: invalid, values});

    setPending(true);
    const failed: ContactState = {status: 'failed', reason: 'unavailable', values};
    answer(await submitContact(IDLE, data).catch(() => failed));
    setPending(false);
  };

  /** Après un premier refus, l'erreur d'un champ suit ce qu'on y écrit. */
  const recheck = (event: FormEvent<HTMLFormElement>) => {
    const {name, value} = event.target as HTMLInputElement;
    const id = FIELDS.find((field) => field === name);
    if (errors && id) setErrors({...errors, [id]: errorOf(id, value)});
  };

  const describe = (id: FieldId, code: ErrorCode) => {
    if (code === 'too-long') return t('errors.tooLong', {max: MAX_LENGTH[id]});
    return t(code === 'email' ? 'errors.email' : `errors.required.${id}`);
  };

  /** Ce que partagent les quatre champs. */
  const control = (id: FieldId) => ({
    id,
    name: id,
    required: true,
    defaultValue: 'values' in posted ? posted.values[id] : undefined,
    'aria-invalid': Boolean(errors?.[id]),
    'aria-describedby': errors?.[id] && `${id}-error`,
    // Page revenue sans JavaScript : le navigateur va lui-même au premier champ à corriger.
    autoFocus: FIELDS.find((field) => errorsOf(posted)?.[field]) === id,
  });

  const field = (id: FieldId, input: React.ReactNode) => {
    const code = errors?.[id];
    return (
      <Field data-invalid={code ? true : undefined}>
        <FieldLabel htmlFor={id}>{t(`fields.${id}`)}</FieldLabel>
        {input}
        {code && <FieldError id={`${id}-error`}>{describe(id, code)}</FieldError>}
      </Field>
    );
  };

  const reply =
    state.status === 'sent'
      ? 'sent'
      : state.status === 'failed'
        ? state.reason === 'too-many'
          ? 'tooMany'
          : 'unavailable'
        : undefined;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-8">
      {reply && (
        // Les faisceaux visent ce cadre, immobile : la réponse, elle, arrive en glissant.
        <div data-thread="note">
          <div
            ref={note}
            role={reply === 'sent' ? 'status' : 'alert'}
            tabIndex={-1}
            // Écrit par le serveur, pour une page revenue sans JavaScript.
            // eslint-disable-next-line jsx-a11y/no-autofocus
            autoFocus
            className={clsx(styles.note, reply !== 'sent' && styles.failed)}
          >
            <p className={styles.noteTitle}>{t(`${reply}.title`)}</p>
            <p className={styles.noteText}>
              {t.rich(`${reply}.text`, {
                mail: (chunks) => <a href={`mailto:${SITE.email}`}>{chunks}</a>,
              })}
            </p>
          </div>
        </div>
      )}

      {reply !== 'sent' && (
        // `noValidate` : le navigateur parlerait sa langue, pas celle de la page.
        <form
          ref={form}
          action={post}
          onSubmit={submit}
          onChange={recheck}
          noValidate
          className="grid grid-cols-[minmax(0,1fr)] gap-8"
        >
          {field('name', <Input {...control('name')} autoComplete="name" />)}
          {field('email', <Input {...control('email')} type="email" autoComplete="email" />)}
          {field('subject', <Input {...control('subject')} autoComplete="off" />)}
          {field('message', <Textarea {...control('message')} autoComplete="off" />)}

          <div inert aria-hidden className={styles.trap}>
            <label>
              {t('trap')}
              <input
                name={TRAP}
                tabIndex={-1}
                autoComplete="off"
                data-1p-ignore
                data-lpignore="true"
              />
            </label>
          </div>

          {/* Pendant l'envoi, il garde le focus mais ne répond plus. */}
          <Button type="submit" disabled={pending} focusableWhenDisabled className={styles.send}>
            {pending && <Spinner data-icon="inline-start" />}
            {t(pending ? 'sending' : 'send')}
          </Button>
        </form>
      )}
    </div>
  );
}
