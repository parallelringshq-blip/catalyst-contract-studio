import { Link } from "@tanstack/react-router";
import { FileText } from "lucide-react";

export function WorkspaceHeader({ publicView = false }: { publicView?: boolean }) {
  return (
    <header className="border-b bg-card">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-5 sm:px-8">
        <Link to="/" className="flex items-center gap-2.5" aria-label="AgenticMyze contracts home">
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground"><FileText className="size-4" /></span>
          <span className="font-semibold tracking-tight">AgenticMyze</span>
        </Link>
        {!publicView && (
          <nav className="flex items-center gap-5 text-sm">
            <Link to="/" className="font-medium text-primary">Contract Generator</Link>
            <a href="#agreements" className="text-muted-foreground transition-colors hover:text-foreground">Agreements</a>
          </nav>
        )}
      </div>
    </header>
  );
}
