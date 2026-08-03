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
            "group toast group-[.toaster]:bg-gradient-to-r group-[.toaster]:from-kota-green group-[.toaster]:to-kota-green-light group-[.toaster]:text-white group-[.toaster]:border-kota-green-light group-[.toaster]:shadow-xl group-[.toaster]:rounded-lg group-[.toaster]:animate-in group-[.toaster]:fade-in-0 group-[.toaster]:zoom-in-95 group-[.toaster]:slide-in-from-top-2 group-[.toaster]:duration-300",
          description: "group-[.toast]:text-white/90",
          actionButton:
            "group-[.toast]:bg-white group-[.toast]:text-kota-green group-[.toast]:hover:scale-105 group-[.toast]:transition-transform group-[.toast]:font-semibold",
          cancelButton: "group-[.toast]:bg-white/20 group-[.toast]:text-white",
          success:
            "group-[.toaster]:border-kota-green-light group-[.toaster]:shadow-[0_0_20px_hsl(var(--kota-green-light)/0.4)]",
          error:
            "group-[.toaster]:border-destructive/60 group-[.toaster]:shadow-[0_0_20px_hsl(var(--destructive)/0.4)]",
          warning:
            "group-[.toaster]:border-kota-green-light/80 group-[.toaster]:shadow-[0_0_20px_hsl(var(--kota-green-light)/0.45)]",
          info:
            "group-[.toaster]:border-kota-green/70 group-[.toaster]:shadow-[0_0_20px_hsl(var(--kota-green)/0.45)]",
        },
      }}
      {...props}
    />
  );
};

export { Toaster, toast };
