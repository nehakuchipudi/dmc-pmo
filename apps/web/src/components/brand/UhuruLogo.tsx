export function UhuruLogo({ mark = false, className = "uhuru-logo" }: { mark?: boolean; className?: string }) {
  return <img src={mark ? "/brand/uhuru-mark.png" : "/brand/uhuru-logo.png"} alt="Uhuru" className={className} />;
}
