import CampaignComposer from '@/features/admin/components/CampaignComposer';

export default function AdminMarketingPage() {
  return (
    <div>
      <div className="mb-6">
        <p className="ledger-label mb-1">Outreach</p>
        <h1 className="font-display text-4xl font-medium leading-none sm:text-5xl">Emails</h1>
      </div>
      <CampaignComposer />
    </div>
  );
}
