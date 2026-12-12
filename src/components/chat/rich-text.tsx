import { Fragment } from "react";

/** Roleplay actions between asterisks, such as *smiles* or **smiles**, render as soft italics. */
export function RichText({ text }: { text: string }) {
  const parts = text.split(/(\*{1,2}[^*\n]+\*{1,2})/g);
  return (
    <>
      {parts.map((part, i) =>
        part.length > 2 && part.startsWith("*") && part.endsWith("*") ? (
          <span key={i} className="rp-action">
            {part.replace(/^\*+|\*+$/g, "")}
          </span>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </>
  );
}
