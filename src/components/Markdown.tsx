import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

/**
 * Renders Markdown written by the AI (lessons, tutor answers, feedback).
 * Safe by construction: raw HTML in the text is NOT rendered (react-markdown escapes it),
 * images are dropped and links are shown as plain text so nothing can lead students off the app.
 */
export function Markdown({ children, className = "" }: { children: string; className?: string }) {
  return (
    <div className={`prose-lite ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        skipHtml
        components={{
          img: () => null,
          a: ({ children: c }) => <span>{c}</span>,
          h1: ({ children: c }) => <h3>{c}</h3>,
          h2: ({ children: c }) => <h3>{c}</h3>,
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
