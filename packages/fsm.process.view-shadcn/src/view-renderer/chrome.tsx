// The renderer's own parts drawn with shadcn/ui: the empty state, a surface's frame, a refused
// write, an unsupported component, this client's transfers and an opened file's preview. The
// renderer is @statewalker/webrun-views-react; these are its chrome, registered with the basic
// components (`createRegistry`).

import {
  Button,
  buttonVariants,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  cn,
} from "@statewalker/ui.view.shadcn";
import type { Chrome, PreviewProps } from "@statewalker/webrun-views-react";
import { formatSize, PreviewBody } from "@statewalker/webrun-views-react";
import { CircleAlertIcon, DownloadIcon, XIcon } from "lucide-react";
import { Alert, AlertDescription } from "../ui/alert.tsx";
import { Empty, EmptyDescription } from "../ui/empty.tsx";

/** A preview's frame: a bordered box of a fixed height. */
const FRAME = "h-80 w-full rounded-md border";

function ShadcnPreview({ name, size, downloadUrl, close, body }: PreviewProps) {
  return (
    <Card role="dialog" aria-label={`Preview of ${name}`}>
      <CardHeader className="p-4">
        <CardTitle className="truncate">{name}</CardTitle>
        <CardDescription>{formatSize(size)}</CardDescription>
      </CardHeader>
      <CardContent className="p-4 pt-0">
        {body ? (
          <PreviewBody
            {...body}
            name={name}
            className={
              body.kind === "image"
                ? "max-h-[60vh] max-w-full rounded-md border object-contain"
                : body.kind === "download"
                  ? "text-sm text-muted-foreground"
                  : FRAME
            }
          />
        ) : null}
      </CardContent>
      <CardFooter className="gap-2 p-4 pt-0">
        {downloadUrl ? (
          <a
            data-slot="button"
            className={buttonVariants({ variant: "outline", size: "sm" })}
            href={downloadUrl}
            download={name}
          >
            <DownloadIcon data-icon="inline-start" />
            Download
          </a>
        ) : null}
        <Button type="button" size="sm" variant="ghost" onClick={close}>
          <XIcon data-icon="inline-start" />
          Close
        </Button>
      </CardFooter>
    </Card>
  );
}

/** The chrome in the shadcn look. */
export const shadcnChrome: Chrome = {
  Empty: () => (
    <Empty>
      <EmptyDescription>No views yet</EmptyDescription>
    </Empty>
  ),
  Surface: ({ surfaceId, children }) => (
    <section className="flex min-w-0 flex-col gap-3" data-surface={surfaceId}>
      {children}
    </section>
  ),
  Refusal: ({ refusal, dismiss }) => (
    <Alert variant="destructive">
      <CircleAlertIcon />
      <AlertDescription className="flex flex-wrap items-center gap-2">
        <span className="min-w-0 flex-1">
          Write to {refusal.path} refused: {refusal.refusal}
          {refusal.detail ? ` (${refusal.detail})` : ""}
        </span>
        <Button type="button" size="xs" variant="outline" onClick={dismiss}>
          <XIcon data-icon="inline-start" />
          Dismiss
        </Button>
      </AlertDescription>
    </Alert>
  ),
  Unsupported: ({ node }) => (
    <Alert role="note" data-component={node.componentId}>
      <AlertDescription>Unsupported component: {node.type}</AlertDescription>
    </Alert>
  ),
  Transfers: ({ transfers }) => (
    <ul className="flex flex-col gap-1 text-xs text-muted-foreground" role="status">
      {transfers.map((t) => (
        <li
          key={t.id}
          data-status={t.status}
          className={cn(t.status === "failed" && "text-destructive")}
        >
          {t.kind === "open" ? "Opening" : "Uploading"} {t.name}
          {t.status === "running" ? "…" : t.status === "done" ? ": done" : `: ${t.error}`}
        </li>
      ))}
    </ul>
  ),
  Preview: ShadcnPreview,
};
