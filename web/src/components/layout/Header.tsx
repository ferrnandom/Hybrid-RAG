import { Layers, Moon, SquarePen, Sun, TriangleAlert } from "lucide-react";

import { GithubIcon, LinkedinIcon } from "@/components/icons/BrandIcons";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { IconLink } from "@/components/ui/IconLink";
import type { HealthState } from "@/hooks/useHealth";
import type { Theme } from "@/hooks/useTheme";

const REPO_URL = "https://github.com/ferrnandom/Hybrid-RAG";
const LINKEDIN_URL =
  "https://www.linkedin.com/in/fernando-moyano-ram%C3%ADrez-94602319b/";

interface HeaderProps {
  health: HealthState;
  theme: Theme;
  onToggleTheme: () => void;
  onNewChat: () => void;
  canClear: boolean;
}

export function Header({
  health,
  theme,
  onToggleTheme,
  onNewChat,
  canClear,
}: HeaderProps) {
  return (
    <header className="border-border bg-surface/80 border-b backdrop-blur">
      <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between gap-3 px-4">
        <h1 className="text-foreground text-sm font-semibold tracking-tight">
          Document Assistant
        </h1>

        <div className="flex items-center gap-2">
          {health.status === "ok" && (
            <Badge>
              <Layers className="h-3 w-3" />
              {health.chunks.toLocaleString()} chunks
            </Badge>
          )}
          {/* A dead database is worth saying out loud, not hiding behind an empty space. */}
          {health.status === "error" && (
            <Badge tone="danger">
              <TriangleAlert className="h-3 w-3" />
              database unreachable
            </Badge>
          )}

          <IconLink href={REPO_URL} label="Source code on GitHub">
            <GithubIcon className="h-4 w-4" />
          </IconLink>

          <IconLink href={LINKEDIN_URL} label="Fernando Moyano on LinkedIn">
            <LinkedinIcon className="h-4 w-4" />
          </IconLink>

          {/* Divides "about this project" from "operate this app". */}
          <span aria-hidden="true" className="bg-border mx-1 h-5 w-px" />

          <Button
            variant="ghost"
            size="icon"
            onClick={onNewChat}
            disabled={!canClear}
            aria-label="New chat"
            title="New chat"
          >
            <SquarePen className="h-4 w-4" />
          </Button>

          <Button
            variant="ghost"
            size="icon"
            onClick={onToggleTheme}
            aria-label={theme === "dark" ? "Use light theme" : "Use dark theme"}
            title={theme === "dark" ? "Light theme" : "Dark theme"}
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>
    </header>
  );
}
