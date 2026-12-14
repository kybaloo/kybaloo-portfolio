/** Données structurées pour les moteurs, à poser dans la page qu'elles décrivent. */
export function JsonLd({data}: {data: object}) {
  return (
    <script
      type="application/ld+json"
      // `<` échappé : un texte contenant « </script> » fermerait la balise.
      dangerouslySetInnerHTML={{__html: JSON.stringify(data).replace(/</g, '\\u003c')}}
    />
  );
}
