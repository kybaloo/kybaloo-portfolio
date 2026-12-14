'use client';

import {useTranslations} from 'next-intl';
import {useEffect, useRef, useState} from 'react';
import {Button} from '@/components/ui/button';

/** Une commande à copier. Presse-papiers refusé : elle est sélectionnée, prête à l'être. */
export function Install({command}: {command: string}) {
  const t = useTranslations('study');
  const code = useRef<HTMLElement>(null);
  const [done, setDone] = useState<'copied' | 'selected'>();

  useEffect(() => {
    if (!done) return;
    const timer = setTimeout(() => setDone(undefined), 2400);
    return () => clearTimeout(timer);
  }, [done]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(command);
      setDone('copied');
    } catch {
      getSelection()?.selectAllChildren(code.current!);
      setDone('selected');
    }
  };

  return (
    <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-4">
      <code
        ref={code}
        className="min-w-0 text-[clamp(1.1875rem,2.6vw,2.375rem)]/[1.3] wrap-anywhere"
      >
        {command}
      </code>
      <Button onClick={copy} className="noscript:hidden">
        {t('copy')}
      </Button>
      <span role="status" className="text-muted-foreground">
        {done && t(done)}
      </span>
    </div>
  );
}
