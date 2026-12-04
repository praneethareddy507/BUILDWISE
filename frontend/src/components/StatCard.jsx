export default function StatCard({
  title,
  value,
  icon: Icon,
  color = "text-blue-600",
  background = "bg-blue-50",
}) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">

      <div className="flex items-center justify-between gap-3">

        <div>
          <p className="text-sm text-slate-500">
            {title}
          </p>

          <h2 className="text-2xl font-bold text-slate-900 mt-2 break-all">
            {value}
          </h2>
        </div>

        <div className={`p-3 rounded-xl ${background}`}>
          <Icon size={26} className={color} />
        </div>

      </div>

    </div>
  );
}