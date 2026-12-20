import { LegalPage } from '@/components/LegalPage';

export const metadata = { title: 'Privacy' };

export default function Privacy() {
  return (
    <LegalPage title="Privacy notice">
      <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">Template. Have this reviewed and completed with your agency details before going live.</p>
      <h2>Who controls your data</h2>
      <p>Your staffing agency is the data controller for the information in Rota. Rota processes it on the agency&apos;s behalf as a data processor, under UK GDPR and the Data Protection Act 2018.</p>
      <h2>What we hold</h2>
      <p>Your name, email, phone number, photo, address, date of birth and emergency contact; your availability, bookings, check-in and check-out times and the site supervisor who confirmed them; timesheets and payslips. If a supervisor allows it, the accuracy of their location when confirming a check-in.</p>
      <h2>Why</h2>
      <p>To offer you shifts, confirm attendance, calculate hours and pay you. The lawful basis is the contract between you and your agency, and the agency&apos;s legal obligations for pay records.</p>
      <h2>Where and how long</h2>
      <p>Data is stored in the UK (London region). Pay and timesheet records are kept for the period your agency sets, normally at least 3 years after the end of the tax year. Other personal details are deleted when you leave, unless the law requires otherwise.</p>
      <h2>Your rights</h2>
      <p>You can ask your agency for a copy of your data, to correct it, or to erase it. Contact your agency first. You can also complain to the Information Commissioner&apos;s Office (ico.org.uk).</p>
      <h2>Cookies</h2>
      <p>Rota uses only essential cookies to keep you signed in. No advertising or tracking cookies are used, so no consent banner is needed for them.</p>
    </LegalPage>
  );
}
