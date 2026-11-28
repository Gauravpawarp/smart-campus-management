import { useContext, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { apiClient, errorMessage } from '../../api/client';
import { checkout, type Proof } from '../../api/checkout';
import {
  Field,
  Select,
  Panel,
  Table,
  Status,
  TaskForm,
  RevisionContext,
  useData,
  personOptions,
  val,
  money,
  type Person,
} from './Controls';
interface Fee {
  id: string;
  title: string;
  amount: string;
  dueDate: string;
  status: string;
  receiptNumber: string | null;
  paidAt: string | null;
}
function Payment({ fee }: { fee: Fee }) {
  const { user } = useAuth(),
    { siteConfig } = useSiteConfig(),
    { changed } = useContext(RevisionContext);
  const [busy, setBusy] = useState(false),
    [note, setNote] = useState('');
  const key = ['checkout', user!.institutionId, user!.id, fee.id].join('.');
  async function verify(proof: Proof) {
    sessionStorage.setItem(key, JSON.stringify(proof));
    try {
      await apiClient.post('/fees/razorpay/verify', {
        feeId: fee.id,
        razorpayOrderId: proof.razorpay_order_id,
        razorpayPaymentId: proof.razorpay_payment_id,
        razorpaySignature: proof.razorpay_signature,
      });
      sessionStorage.removeItem(key);
      changed();
    } catch (e) {
      setNote(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  async function pay() {
    setBusy(true);
    setNote('');
    try {
      const pending = sessionStorage.getItem(key);
      if (pending) {
        await verify(JSON.parse(pending));
        return;
      }
      const {
        data: { order },
      } = await apiClient.post('/fees/razorpay/create-order', { feeId: fee.id });
      const Razorpay = await checkout();
      const gateway = new Razorpay({
        key: order.keyId,
        order_id: order.razorpayOrderId,
        amount: order.amount,
        currency: order.currency,
        name: siteConfig.systemName,
        description: fee.title,
        prefill: { name: user!.fullName, email: user!.email },
        handler: (proof) => void verify(proof),
        modal: { ondismiss: () => setBusy(false) },
      });
      gateway.on('payment.failed', () => {
        setNote('Payment failed. Your invoice remains outstanding.');
        setBusy(false);
      });
      gateway.open();
    } catch (e) {
      setNote(errorMessage(e));
      setBusy(false);
    }
  }
  return (
    <>
      <button disabled={busy} onClick={pay}>
        {busy ? 'Processing…' : sessionStorage.getItem(key) ? 'Retry verification' : 'Pay with Razorpay'}
      </button>
      {note && (
        <p className="notice error" role="alert">
          {note}
        </p>
      )}
    </>
  );
}
export function Fees() {
  const admin = useAuth().user!.role === 'admin';
  const people = useData<{ people: Person[] }>(admin ? '/auth/directory' : undefined);
  const fees = useData<{ fees: Fee[] }>(admin ? undefined : '/fees/me');
  const rows = fees.data?.fees ?? [];
  return (
    <>
      <Status loads={[people, fees]} />
      {admin ? (
        <Panel title="Issue a fee invoice">
          <TaskForm
            submit="Issue invoice"
            run={(f) =>
              apiClient.post('/fees/invoice', {
                studentId: val(f, 'student'),
                title: val(f, 'title'),
                amount: Number(val(f, 'amount')),
                dueDate: val(f, 'date'),
              })
            }
          >
            <Select
              label="Student"
              name="student"
              required
              options={personOptions(people.data?.people.filter((p) => p.role === 'student'))}
            />
            <Field label="Invoice title" name="title" required />
            <Field label="Amount (INR)" name="amount" type="number" step=".01" min=".01" required />
            <Field label="Due date" name="date" type="date" required />
          </TaskForm>
        </Panel>
      ) : (
        <>
          <Panel title="Outstanding invoices">
            {fees.data && (
              <p className="total">
                {money(rows.filter((f) => f.status !== 'paid').reduce((s, r) => s + Number(r.amount), 0))}
              </p>
            )}
            <Table
              headers={['Invoice', 'Due', 'Amount', 'Payment']}
              rows={rows
                .filter((f) => f.status !== 'paid')
                .map((f) => [f.title, f.dueDate, money(f.amount), <Payment key={f.id} fee={f} />])}
              empty="You have no outstanding invoices."
            />
          </Panel>
          <Panel title="Payment history">
            <Table
              headers={['Invoice', 'Paid on', 'Amount', 'Receipt']}
              rows={rows
                .filter((f) => f.status === 'paid')
                .map((f) => [f.title, f.paidAt?.slice(0, 10), money(f.amount), f.receiptNumber])}
              empty="No verified payments yet."
            />
          </Panel>
        </>
      )}
    </>
  );
}
