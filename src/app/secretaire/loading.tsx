export default function Loading() {
    return (
        <div className="max-w-[1600px] mx-auto space-y-6 animate-pulse">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-2 max-w-full">
                    <div className="h-8 w-52 sm:w-64 max-w-full bg-gray-200 rounded-xl" />
                    <div className="h-4 w-72 sm:w-96 max-w-full bg-gray-100 rounded-lg" />
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
                {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="h-32 bg-white rounded-2xl border border-gray-200/80" />
                ))}
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                <div className="xl:col-span-2 h-[420px] bg-white rounded-2xl border border-gray-200/80" />
                <div className="space-y-5">
                    <div className="h-44 bg-white rounded-2xl border border-gray-200/80" />
                    <div className="h-44 bg-gray-900 rounded-2xl" />
                </div>
            </div>
        </div>
    );
}
