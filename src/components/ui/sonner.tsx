import { useTheme } from "next-themes";
import { Toaster as Sonner, toast } from "sonner";

type ToasterProps = React.ComponentProps<typeof Sonner>;

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme();

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      toastOptions={{
        classNames: {
          toast:
            "group toast group-[.toaster]:bg-card/95 group-[.toaster]:text-card-foreground group-[.toaster]:border-border group-[.toaster]:shadow-xl group-[.toaster]:backdrop-blur-sm group-[.toaster]:rounded-lg group-[.toaster]:animate-in group-[.toaster]:fade-in-0 group-[.toaster]:zoom-in-95 group-[.toaster]:slide-in-from-top-2 group-[.toaster]:duration-300",
          description: "group-[.toast]:text-muted-foreground",
          actionButton: "group-[.toast]:bg-primary group-[.toast]:text-primary-foreground group-[.toast]:hover:scale-105 group-[.toast]:transition-transform",
          cancelButton: "group-[.toast]:bg-muted group-[.toast]:text-muted-foreground",
          success: "group-[.toaster]:border-primary/50 group-[.toaster]:bg-gradient-to-r group-[.toaster]:from-primary/20 group-[.toaster]:to-primary/10 group-[.toaster]:shadow-[0_0_20px_hsl(var(--primary)/0.3)]",
          error: "group-[.toaster]:border-destructive/50 group-[.toaster]:bg-gradient-to-r group-[.toaster]:from-destructive/20 group-[.toaster]:to-destructive/10 group-[.toaster]:shadow-[0_0_20px_rgba(220,38,38,0.3)]",
          warning: "group-[.toaster]:border-yellow-500/50 group-[.toaster]:bg-gradient-to-r group-[.toaster]:from-yellow-500/20 group-[.toaster]:to-yellow-500/10 group-[.toaster]:shadow-[0_0_20px_rgba(234,179,8,0.3)]",
          info: "group-[.toaster]:border-blue-500/50 group-[.toaster]:bg-gradient-to-r group-[.toaster]:from-blue-500/20 group-[.toaster]:to-blue-500/10 group-[.toaster]:shadow-[0_0_20px_rgba(59,130,246,0.3)]",
        },
      }}
      {...props}
    />
  );
};

export { Toaster, toast };
