import { Toaster as Sonner, toast } from "sonner";

type ToasterProps = React.ComponentProps<typeof Sonner>;

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="dark"
      className="toaster group"
      toastOptions={{
        classNames: {
          toast:
            "group toast group-[.toaster]:bg-gradient-to-r group-[.toaster]:from-kota-red group-[.toaster]:to-kota-yellow group-[.toaster]:text-white group-[.toaster]:border-kota-yellow group-[.toaster]:shadow-xl group-[.toaster]:rounded-lg group-[.toaster]:animate-in group-[.toaster]:fade-in-0 group-[.toaster]:zoom-in-95 group-[.toaster]:slide-in-from-top-2 group-[.toaster]:duration-300",
          description: "group-[.toast]:text-white/90",
          actionButton: "group-[.toast]:bg-white group-[.toast]:text-kota-red group-[.toast]:hover:scale-105 group-[.toast]:transition-transform group-[.toast]:font-semibold",
          cancelButton: "group-[.toast]:bg-white/20 group-[.toast]:text-white",
          success: "group-[.toaster]:border-kota-yellow group-[.toaster]:shadow-[0_0_20px_hsl(var(--kota-yellow)/0.4)]",
          error: "group-[.toaster]:from-destructive group-[.toaster]:to-kota-red group-[.toaster]:border-destructive/50 group-[.toaster]:shadow-[0_0_20px_hsl(var(--destructive)/0.4)]",
          warning: "group-[.toaster]:from-kota-yellow group-[.toaster]:to-kota-red group-[.toaster]:border-kota-yellow group-[.toaster]:shadow-[0_0_20px_hsl(var(--kota-yellow)/0.4)]",
          info: "group-[.toaster]:from-kota-red group-[.toaster]:to-kota-yellow group-[.toaster]:border-kota-red/50 group-[.toaster]:shadow-[0_0_20px_hsl(var(--kota-red)/0.4)]",
        },
      }}
      {...props}
    />
  );
};

export { Toaster, toast };
