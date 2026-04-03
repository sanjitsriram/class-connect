import { ReactNode } from "react";
import { Card, CardContent } from "@/components/ui/card";

interface StatCardProps {
  title: string;
  value: string | number;
  icon: ReactNode;
  description?: string;
  variant?: "default" | "success" | "warning" | "destructive";
  className?: string;
}

const iconClass = {
  default: "stat-icon-primary",
  success: "stat-icon-success",
  warning: "stat-icon-warning",
  destructive: "stat-icon-destructive",
};

export function StatCard({ title, value, icon, description, variant = "default", className = "" }: StatCardProps) {
  return (
    <Card className={className}>
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{title}</p>
            <p className="text-2xl font-bold tracking-tight">{value}</p>
            {description && <p className="text-xs text-muted-foreground">{description}</p>}
          </div>
          <div className={`p-2.5 rounded-lg ${iconClass[variant]}`}>
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
