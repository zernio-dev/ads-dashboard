import { Button } from '@/components/ui/button';

export function UpsellGate() {
  return (
    <div className="flex flex-col items-center gap-5 px-6 py-24 text-center">
      <span className="font-mono text-sm font-bold text-coral">ADS API ACCESS REQUIRED</span>
      <h2 className="max-w-md text-2xl font-semibold tracking-[-0.02em] text-charcoal">
        Your account is connected, but the Ads API is not enabled yet
      </h2>
      <p className="max-w-md text-base font-medium leading-6 text-charcoal-muted">
        Ads access is included on usage-based plans and available as an add-on for legacy plans.
      </p>
      <div className="flex gap-3">
        <Button
          asChild
          className="rounded-xl bg-coral px-5 font-medium text-white hover:bg-coral/90"
        >
          <a href="https://zernio.com/dashboard" target="_blank" rel="noreferrer">
            Enable in Zernio
          </a>
        </Button>
        <Button
          asChild
          variant="outline"
          className="rounded-xl border-cream-muted bg-white text-charcoal hover:bg-cream"
        >
          <a href="https://zernio.com/docs" target="_blank" rel="noreferrer">
            Read the docs
          </a>
        </Button>
      </div>
    </div>
  );
}
