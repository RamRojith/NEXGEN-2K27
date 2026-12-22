import DecryptedText from './DecryptedText';

/** Heading text that decodes from AI-style glyphs the first time it scrolls into view. */
export default function DecodeText({ text }: { text: string }) {
  return (
    <DecryptedText
      text={text}
      animateOn="view"
      sequential
      speed={35}
      characters="01{}<>/#*"
      scrambleColor="#8B6CFF"
    />
  );
}
