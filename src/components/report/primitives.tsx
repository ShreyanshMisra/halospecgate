import { Check, Copy, ArrowUpRight } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";

export function Section({
  id,
  number,
  label,
  title,
  subtitle,
  children,
}: {
  id: string;
  number: string;
  label: string;
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="report-section">
      <div className="section-kicker">
        <span>{number}</span>
        <span>{label}</span>
        <span className="section-rule" />
      </div>
      <div className="section-heading">
        <h2>{title}</h2>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {children}
    </section>
  );
}
export function Status({
  tone = "good",
  children,
}: {
  tone?: "good" | "warn" | "bad" | "neutral";
  children: ReactNode;
}) {
  return (
    <span className={`status status-${tone}`}>
      <span className="status-dot" />
      {children}
    </span>
  );
}
export function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a className="external-link" href={href} target="_blank" rel="noreferrer">
      {children}
      <ArrowUpRight size={16} strokeWidth={1.5} />
    </a>
  );
}
export function Command({ label, text }: { label: string; text: string }) {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setFailed(true);
    }
  }
  return (
    <div className="command">
      <div className="command-head">
        <span>{label}</span>
        <Button
          variant="ghost"
          size="icon"
          title={copied ? "Copied" : "Copy command"}
          aria-label={`Copy ${label}`}
          onClick={copy}
        >
          {copied ? <Check /> : <Copy />}
        </Button>
      </div>
      <pre>{text}</pre>
      {failed && <p>Clipboard unavailable. Select and copy the command above.</p>}
    </div>
  );
}
