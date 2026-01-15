import type React from "react";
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
      offset={16}
      mobileOffset={12}
      toastOptions={{
        style: {
          padding: '10px 16px',
          fontSize: '14px',
          lineHeight: '1.3',
          minHeight: 'auto',
        },
        classNames: {
          toast:
            "group toast group-[.toaster]:bg-gradient-to-r group-[.toaster]:from-kota-red group-[.toaster]:to-kota-yellow group-[.toaster]:text-white group-[.toaster]:border-none group-[.toaster]:shadow-lg group-[.toaster]:rounded-full group-[.toaster]:max-w-[85vw] group-[.toaster]:w-auto group-[.toaster]:mx-auto group-[.toaster]:text-center group-[.toaster]:animate-in group-[.toaster]:fade-in-0 group-[.toaster]:slide-in-from-top-2 group-[.toaster]:duration-200",
          description: "group-[.toast]:text-white/90 group-[.toast]:text-xs group-[.toast]:mt-0.5",
          actionButton:
            "group-[.toast]:bg-white group-[.toast]:text-kota-red group-[.toast]:rounded-full group-[.toast]:text-xs group-[.toast]:px-3 group-[.toast]:py-1",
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
