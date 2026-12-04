import Link from "next/link";
export default function NotFound() {
  return (
    <div className="py-24 text-center">
      <h1 className="mb-2 text-3xl font-extrabold text-legacy-gold">404</h1>
      <p className="mb-4 text-legacy-muted">هذه الصفحة غير موجودة.</p>
      <Link href="/" className="btn btn-gold">العودة للرئيسية</Link>
    </div>
  );
}
