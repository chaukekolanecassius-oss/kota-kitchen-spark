import { Toaster as Sonner, toast } from "sonner";

type ToasterProps = React.ComponentProps<typeof Sonner>;

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="dark"
      className="toaster group"
      position="top-center"
      duration={2500}
      visibleToasts={1}
      expand={false}
      richColors={false}
      closeButton={false}
      gap={8}
      toastOptions={{
        classNames: {
          toast:
            "group toast group-[.toaster]:bg-gradient-to-r group-[.toaster]:from-kota-red group-[.toaster]:to-kota-yellow group-[.toaster]:text-white group-[.toaster]:border-none group-[.toaster]:shadow-lg group-[.toaster]:rounded-full group-[.toaster]:py-2 group-[.toaster]:px-4 group-[.toaster]:text-sm group-[.toaster]:font-medium group-[.toaster]:max-w-[90vw] group-[.toaster]:w-auto group-[.toaster]:mx-auto",
          description: "group-[.toast]:text-white/90 group-[.toast]:text-xs",
          actionButton:
            "group-[.toast]:bg-white group-[.toast]:text-kota-red group-[.toast]:hover:scale-105 group-[.toast]:transition-transform group-[.toast]:font-semibold group-[.toast]:rounded-full group-[.toast]:text-xs",
          cancelButton: "group-[.toast]:bg-white/20 group-[.toast]:text-white group-[.toast]:rounded-full group-[.toast]:text-xs",
          success:
            "group-[.toaster]:shadow-[0_4px_12px_hsl(var(--kota-yellow)/0.3)]",
          error:
            "group-[.toaster]:shadow-[0_4px_12px_hsl(var(--destructive)/0.3)]",
          warning:
            "group-[.toaster]:shadow-[0_4px_12px_hsl(var(--kota-yellow)/0.35)]",
          info:
            "group-[.toaster]:shadow-[0_4px_12px_hsl(var(--kota-red)/0.35)]",
        },
      }}
      {...props}
    />
  );
};

export { Toaster, toast };
