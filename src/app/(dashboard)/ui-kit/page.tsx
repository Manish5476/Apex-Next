'use client';

import * as React from 'react';
import { Plus, Save, Trash2, Download, Mail, Search, Sparkles } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Checkbox,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
  Textarea,
} from '@/components/ui';

export default function UiKitPage() {
  const [loading, setLoading] = React.useState(false);
  const [activeSwitch, setActiveSwitch] = React.useState(true);
  const [checked, setChecked] = React.useState(true);

  const triggerLoading = () => {
    setLoading(true);
    setTimeout(() => setLoading(false), 1200);
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
          Phase 1 UI Kit & Component System
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Standardized buttons, inputs, badges, switches, dialogs, and surface tokens for Apex Next.
        </p>
      </div>

      {/* Buttons Showcase */}
      <Card>
        <CardHeader>
          <CardTitle>Buttons & Action States</CardTitle>
          <CardDescription>All variants, sizes, icon pairings, and loading states.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="default">
              <Save /> Save Changes
            </Button>
            <Button variant="gradient">
              <Sparkles /> Primary Gradient
            </Button>
            <Button variant="secondary">
              <Download /> Export CSV
            </Button>
            <Button variant="outline">
              <Plus /> Add Item
            </Button>
            <Button variant="ghost">Cancel</Button>
            <Button variant="destructive">
              <Trash2 /> Delete
            </Button>
            <Button variant="link">Learn more</Button>
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t border-[var(--border-primary)] pt-4">
            <Button size="xs">Extra Small</Button>
            <Button size="sm">Small</Button>
            <Button size="md">Medium (Default)</Button>
            <Button size="lg">Large CTA</Button>
            <Button size="icon" variant="outline" aria-label="Search">
              <Search />
            </Button>
            <Button loading={loading} onClick={triggerLoading}>
              {loading ? 'Saving...' : 'Click to Test Loading'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Form Controls */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Inputs & Selection Controls</CardTitle>
            <CardDescription>Accessible labels, icon adornments, validation & selects.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="demo-email" required>
                Email Address
              </Label>
              <Input
                id="demo-email"
                type="email"
                placeholder="name@company.com"
                leftIcon={<Mail className="h-4 w-4" />}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="demo-error">Validation Error State</Label>
              <Input id="demo-error" error defaultValue="Invalid input" />
              <span className="text-xs text-[var(--color-error)]">
                Please enter a valid value.
              </span>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label>Customer Type</Label>
              <Select defaultValue="retail">
                <SelectTrigger>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="retail">Retail Customer</SelectItem>
                  <SelectItem value="wholesale">Wholesale Partner</SelectItem>
                  <SelectItem value="enterprise">Enterprise Account</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="demo-notes">Notes</Label>
              <Textarea id="demo-notes" placeholder="Enter additional details..." />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Badges, Toggles & Modals</CardTitle>
            <CardDescription>Status indicators, binary controls, and Radix dialogs.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            <div className="flex flex-wrap gap-2">
              <Badge>Default</Badge>
              <Badge variant="secondary">Secondary</Badge>
              <Badge variant="success">Active</Badge>
              <Badge variant="warning">Pending</Badge>
              <Badge variant="destructive">Overdue</Badge>
              <Badge variant="outline">Draft</Badge>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-[var(--border-primary)] p-3.5">
              <div>
                <p className="text-sm font-semibold text-[var(--text-primary)]">Active Status</p>
                <p className="text-xs text-[var(--text-tertiary)]">Enable record in sales channels</p>
              </div>
              <Switch checked={activeSwitch} onCheckedChange={setActiveSwitch} />
            </div>

            <label className="flex items-center gap-2.5 text-sm font-medium text-[var(--text-primary)] cursor-pointer">
              <Checkbox checked={checked} onCheckedChange={(v) => setChecked(v === true)} />
              <span>Billing address same as shipping</span>
            </label>

            <div>
              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="outline">Open Sample Dialog</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Confirm Action</DialogTitle>
                    <DialogDescription>
                      This Radix-powered dialog supports keyboard escape, focus trapping, and frosted backdrop.
                    </DialogDescription>
                  </DialogHeader>
                  <DialogFooter>
                    <Button variant="ghost">Cancel</Button>
                    <Button>Confirm</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
