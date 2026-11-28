import Link from 'next/link';
import { ArrowLeft, Layers } from 'lucide-react';
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui';

interface ModulePlaceholderProps {
  title: string;
  description: string;
  endpoint: string;
  phase?: string;
}

export function ModulePlaceholder({
  title,
  description,
  endpoint,
  phase = 'Phase 2 Ready',
}: ModulePlaceholderProps) {
  return (
    <Card className="border-dashed">
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[color-mix(in_srgb,var(--accent-primary)_12%,transparent)] text-[var(--accent-primary)]">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <CardTitle>{title}</CardTitle>
              <CardDescription>{description}</CardDescription>
            </div>
          </div>
          <Badge>{phase}</Badge>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-xs text-[var(--text-secondary)]">
          Backend API Endpoint: <code className="rounded bg-[var(--bg-tertiary)] px-1.5 py-0.5 font-mono">{endpoint}</code>
        </div>
        <Button variant="outline" size="sm" asChild>
          <Link href="/dashboard">
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Dashboard
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}
