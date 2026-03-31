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
    <Card className={`group hover:shadow-float transition-all duration-300 ${className}`}>
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div className="space-y-1.5">
            <p className="text-[13px] font-medium text-muted-foreground">{title}</p>
            <p className="text-3xl font-extrabold tracking-tight">{value}</p>
            {description && <p className="text-xs text-muted-foreground">{description}</p>}
          </div>
          <div className={`p-3 rounded-xl transition-transform duration-300 group-hover:scale-110 ${iconClass[variant]}`}>
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
