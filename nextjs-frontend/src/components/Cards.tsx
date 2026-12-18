import type { ReactNode } from "react";

type Props = { children: ReactNode; className?: string };

export function CardContent({ children, className = "" }: Props) {
  return <div className={`card ${className}`}>{children}</div>;
}

export function HeroCard({ children, className = "" }: Props) {
  return <CardContent className={`hero ${className}`}>{children}</CardContent>;
}
