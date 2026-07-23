import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export function UpsellGate() {
  return (
    <div className="flex flex-1 items-center justify-center p-8">
      <Card className="max-w-md text-center">
        <CardHeader>
          <CardTitle>Ads API access required</CardTitle>
          <CardDescription>
            Your Zernio account is connected, but it does not have access to the Ads API yet. Ads
            access is included on usage-based plans and available as an add-on for legacy plans.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex justify-center gap-3">
          <Button asChild>
            <a href="https://zernio.com/dashboard" target="_blank" rel="noreferrer">
              Enable in Zernio
            </a>
          </Button>
          <Button variant="outline" asChild>
            <a href="https://zernio.com/docs" target="_blank" rel="noreferrer">
              Read the docs
            </a>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
