import { LegalPage } from '@/components/LegalPage';

export const metadata = { title: 'Terms' };

export default function Terms() {
  return (
    <LegalPage title="Terms of use">
      <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">Template. Have this reviewed before going live.</p>
      <h2>Using Rota</h2>
      <p>Rota is provided to you by your staffing agency so you can book shifts, check in and see your payslips. Keep your password private and do not share your check-in code.</p>
      <h2>Bookings</h2>
      <p>A booking is confirmed when the app says Confirmed. Cancel through the app before the cut-off your agency sets; after that, contact your agency directly.</p>
      <h2>Data processing for agencies</h2>
      <p>Agencies act as data controller. Rota acts as processor: it processes personal data only on the agency&apos;s instructions, keeps it in the UK, uses appropriate security, uses sub-processors (Supabase for hosting, Vercel for the web app, Resend for email) under written terms, helps the agency answer subject requests, and deletes or returns data at the end of the service.</p>
    </LegalPage>
  );
}
