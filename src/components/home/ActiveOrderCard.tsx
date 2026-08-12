import { Link } from "react-router-dom";
import { Bike, ChefHat, CheckCircle2, PackageCheck } from "lucide-react";
import { ORDER_STAGES, stageIndex, type HomeOrder } from "@/hooks/useHomeFeed";

const ICONS = [CheckCircle2, ChefHat, PackageCheck, Bike];

const ActiveOrderCard = ({ order }: { order: HomeOrder }) => {
  const current = stageIndex(order.status);
  const awaitingPayment = order.payment_status === "pending";

  return (
    <section className="px-4 pt-4">
      <Link
        to="/receipts"
        className="block overflow-hidden rounded-3xl border border-kota-green/25 bg-card p-4 shadow-[0_14px_30px_-24px_hsl(var(--kota-green))] transition-transform active:scale-[0.99]"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-kota-green">
              {awaitingPayment ? "Payment pending" : "Active order"}
            </p>
            <p className="truncate text-sm font-bold text-foreground">
              Order #{order.order_number ?? "—"} · R{Number(order.total_amount).toFixed(2)}
            </p>
          </div>
          <span className="shrink-0 rounded-full bg-kota-green px-3 py-1.5 text-xs font-semibold text-primary-foreground">
            {awaitingPayment ? "Pay now" : "Track"}
          </span>
        </div>

        <div className="mt-4 flex items-center">
          {ORDER_STAGES.map((stage, i) => {
            const Icon = ICONS[i];
            const done = i <= current;
            return (
              <div key={stage.key} className="flex min-w-0 flex-1 flex-col items-center">
                <div className="flex w-full items-center">
                  <span
                    className={`h-0.5 flex-1 ${i === 0 ? "opacity-0" : done ? "bg-kota-green" : "bg-muted"}`}
                  />
                  <span
                    className={`grid h-7 w-7 shrink-0 place-items-center rounded-full ${
                      done ? "bg-kota-green text-primary-foreground" : "bg-muted text-muted-foreground"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <span
                    className={`h-0.5 flex-1 ${
                      i === ORDER_STAGES.length - 1 ? "opacity-0" : i < current ? "bg-kota-green" : "bg-muted"
                    }`}
                  />
                </div>
                <span
                  className={`mt-1.5 truncate text-[10px] font-medium ${
                    done ? "text-foreground" : "text-muted-foreground"
                  }`}
                >
                  {stage.label}
                </span>
              </div>
            );
          })}
        </div>
      </Link>
    </section>
  );
};

export default ActiveOrderCard;
