"use client";

import { useState, useEffect, useCallback } from "react";
import {
    Calendar,
    Bell,
    Plus,
    Envelope,
    CheckCircle,
    Trash,
    Car,
    ChevronLeft,
    ChevronRight,
    AlertTriangle,
    Clock,
    Search,
} from "reicon-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    getReminders,
    createReminder,
    updateReminderStatus,
    deleteReminder,
    sendReminderEmailAction,
    getVehiclesForReminder,
} from "@/app/actions/agenda";
import { DeleteConfirmDialog } from "@/components/modals/delete-confirm-dialog";

const REMINDER_TYPES = [
    "Vidange",
    "Révision complète",
    "Pneus",
    "Courroie de distribution",
    "Plaquettes de frein",
    "Contrôle technique",
    "Filtre à air",
    "Climatisation",
    "Batterie",
    "Autre",
];

const STATUS_STYLES: Record<string, { bg: string; text: string; dot: string }> = {
    "À venir": { bg: "bg-blue-50 border-blue-200", text: "text-blue-700", dot: "bg-blue-500" },
    "Envoyé": { bg: "bg-amber-50 border-amber-200", text: "text-amber-700", dot: "bg-amber-500" },
    "Effectué": { bg: "bg-emerald-50 border-emerald-200", text: "text-emerald-700", dot: "bg-emerald-500" },
    "Expiré": { bg: "bg-red-50 border-red-200", text: "text-red-700", dot: "bg-red-500" },
};

const MONTHS_FR = [
    "Janvier", "Février", "Mars", "Avril", "Mai", "Juin",
    "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre",
];

const DAYS_FR = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

interface ReminderWithVehicle {
    id: string;
    vehicleId: string;
    type: string;
    description: string | null;
    dueDate: string;
    dueMileage: number | null;
    status: string;
    emailSentAt: string | null;
    notes: string | null;
    createdAt: string;
    vehicle: {
        id: string;
        brand: string;
        model: string;
        plate: string;
        owner: {
            id: string;
            name: string;
            email: string | null;
            phone: string;
        };
    };
}

interface VehicleOption {
    id: string;
    brand: string;
    model: string;
    plate: string;
    owner: { name: string; email: string | null };
}

export function AgendaClient() {
    const today = new Date();
    const [currentMonth, setCurrentMonth] = useState(today.getMonth());
    const [currentYear, setCurrentYear] = useState(today.getFullYear());
    const [reminders, setReminders] = useState<ReminderWithVehicle[]>([]);
    const [vehicles, setVehicles] = useState<VehicleOption[]>([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [selectedDay, setSelectedDay] = useState<number | null>(null);
    const [statusFilter, setStatusFilter] = useState("all");
    const [searchQuery, setSearchQuery] = useState("");
    const [actionLoading, setActionLoading] = useState<string | null>(null);
    const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
    const [toast, setToast] = useState<{ type: "success" | "error"; message: string } | null>(null);

    const [form, setForm] = useState({
        vehicleId: "",
        type: "Vidange",
        description: "",
        dueDate: "",
        dueMileage: "",
        notes: "",
    });

    const showToast = (type: "success" | "error", message: string) => {
        setToast({ type, message });
        setTimeout(() => setToast(null), 4000);
    };

    const fetchData = useCallback(async () => {
        setLoading(true);
        const [remRes, vehRes] = await Promise.all([
            getReminders({ status: statusFilter, month: currentMonth, year: currentYear }),
            getVehiclesForReminder(),
        ]);
        if (remRes.success) setReminders((remRes.data || []) as unknown as ReminderWithVehicle[]);
        if (vehRes.success) setVehicles((vehRes.data || []) as unknown as VehicleOption[]);
        setLoading(false);
    }, [currentMonth, currentYear, statusFilter]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handlePrevMonth = () => {
        if (currentMonth === 0) {
            setCurrentMonth(11);
            setCurrentYear((y) => y - 1);
        } else {
            setCurrentMonth((m) => m - 1);
        }
        setSelectedDay(null);
    };

    const handleNextMonth = () => {
        if (currentMonth === 11) {
            setCurrentMonth(0);
            setCurrentYear((y) => y + 1);
        } else {
            setCurrentMonth((m) => m + 1);
        }
        setSelectedDay(null);
    };

    const handleCreate = async () => {
        if (!form.vehicleId || !form.dueDate) {
            showToast("error", "Veuillez remplir le véhicule et la date.");
            return;
        }
        setActionLoading("create");
        const res = await createReminder({
            vehicleId: form.vehicleId,
            type: form.type,
            description: form.description || undefined,
            dueDate: form.dueDate,
            dueMileage: form.dueMileage ? Number(form.dueMileage) : null,
            notes: form.notes || undefined,
        });
        setActionLoading(null);
        if (res.success) {
            showToast("success", "Rappel créé avec succès !");
            setShowForm(false);
            setForm({ vehicleId: "", type: "Vidange", description: "", dueDate: "", dueMileage: "", notes: "" });
            fetchData();
        } else {
            showToast("error", res.error || "Erreur");
        }
    };

    const handleSendEmail = async (id: string) => {
        setActionLoading(id);
        const res = await sendReminderEmailAction(id);
        setActionLoading(null);
        if (res.success) {
            showToast("success", res.message || "Email envoyé !");
            fetchData();
        } else {
            showToast("error", res.error || "Erreur lors de l'envoi");
        }
    };

    const handleMarkDone = async (id: string) => {
        setActionLoading(id);
        const res = await updateReminderStatus(id, "Effectué");
        setActionLoading(null);
        if (res.success) {
            showToast("success", "Rappel marqué comme effectué.");
            fetchData();
        } else {
            showToast("error", res.error || "Erreur");
        }
    };

        const handleDelete = (id: string) => {
            setDeleteTargetId(id);
        };

        const confirmDelete = async () => {
            if (!deleteTargetId) return;
            const targetId = deleteTargetId;
            setDeleteTargetId(null);
            setActionLoading(targetId);
            const res = await deleteReminder(targetId);
            setActionLoading(null);
            if (res.success) {
                showToast("success", "Rappel supprimé.");
                fetchData();
            } else {
                showToast("error", res.error || "Erreur");
            }
        };

        // Calendar grid
        const firstDay = new Date(currentYear, currentMonth, 1);
        const lastDay = new Date(currentYear, currentMonth + 1, 0);
        const startOffset = (firstDay.getDay() + 6) % 7;
        const daysInMonth = lastDay.getDate();

        const remindersByDay: Record<number, ReminderWithVehicle[]> = {};
        reminders.forEach((r) => {
            const d = new Date(r.dueDate);
            if (d.getMonth() === currentMonth && d.getFullYear() === currentYear) {
                const day = d.getDate();
                if (!remindersByDay[day]) remindersByDay[day] = [];
                remindersByDay[day].push(r);
            }
        });

        const isToday = (day: number) =>
            day === today.getDate() && currentMonth === today.getMonth() && currentYear === today.getFullYear();

        const filteredReminders = selectedDay !== null
            ? (remindersByDay[selectedDay] || [])
            : reminders;

        const searchedReminders = searchQuery
            ? filteredReminders.filter((r) => {
                const q = searchQuery.toLowerCase();
                return (
                    r.vehicle.brand.toLowerCase().includes(q) ||
                    r.vehicle.model.toLowerCase().includes(q) ||
                    r.vehicle.plate.toLowerCase().includes(q) ||
                    r.vehicle.owner.name.toLowerCase().includes(q) ||
                    r.type.toLowerCase().includes(q)
                );
            })
            : filteredReminders;

        const todayCount = reminders.filter((r) => {
            const d = new Date(r.dueDate);
            return isToday(d.getDate()) && (r.status === "À venir" || r.status === "Envoyé");
        }).length;

        return (
            <div className="max-w-[1200px] mx-auto space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight flex items-center gap-3">
                            <Calendar className="h-7 w-7 text-primary shrink-0" />
                            <span>Agenda Entretien</span>
                        </h1>
                        <p className="text-sm text-gray-500 mt-1">
                            Planifiez les rappels de vidange, révision et entretien pour chaque véhicule.
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
                        {todayCount > 0 && (
                            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold">
                                <Bell className="h-4 w-4 shrink-0" />
                                {todayCount} rappel(s) aujourd&apos;hui
                            </div>
                        )}
                        <Button
                            onClick={() => setShowForm(!showForm)}
                            className="h-11 sm:h-10 px-4 rounded-xl bg-primary hover:bg-primary/90 text-white font-semibold gap-2 w-full sm:w-auto cursor-pointer"
                        >
                            <Plus className="h-4 w-4" /> Nouveau rappel
                        </Button>
                    </div>
                </div>

                {/* Toast */}
                {toast && (
                    <div className={`flex items-center gap-2 px-4 py-3 rounded-xl text-xs font-semibold ${toast.type === "success"
                        ? "bg-emerald-50 border border-emerald-200 text-emerald-800"
                        : "bg-red-50 border border-red-200 text-red-800"
                        }`}>
                        <CheckCircle className="h-4 w-4 shrink-0" />
                        {toast.message}
                    </div>
                )}

                {/* Create Form */}
                {showForm && (
                    <div className="bg-white rounded-2xl p-5 sm:p-6 border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] space-y-4">
                        <h2 className="text-base font-bold text-gray-900">Créer un rappel d&apos;entretien</h2>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-gray-600">Véhicule *</label>
                                <select
                                    value={form.vehicleId}
                                    onChange={(e) => setForm({ ...form, vehicleId: e.target.value })}
                                    className="w-full h-11 rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/20"
                                >
                                    <option value="">Sélectionner un véhicule</option>
                                    {vehicles.map((v) => (
                                        <option key={v.id} value={v.id}>
                                            {v.brand} {v.model} — {v.plate} ({v.owner.name})
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-gray-600">Type d&apos;entretien *</label>
                                <select
                                    value={form.type}
                                    onChange={(e) => setForm({ ...form, type: e.target.value })}
                                    className="w-full h-11 rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/20"
                                >
                                    {REMINDER_TYPES.map((t) => (
                                        <option key={t} value={t}>{t}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-gray-600">Date prévue *</label>
                                <Input
                                    type="datetime-local"
                                    value={form.dueDate}
                                    onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                                    className="h-11 rounded-xl border-gray-200"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-gray-600">Kilométrage prévu</label>
                                <Input
                                    type="number"
                                    placeholder="Ex: 50000"
                                    value={form.dueMileage}
                                    onChange={(e) => setForm({ ...form, dueMileage: e.target.value })}
                                    className="h-11 rounded-xl border-gray-200"
                                />
                            </div>
                            <div className="sm:col-span-2 space-y-1.5">
                                <label className="text-xs font-semibold text-gray-600">Notes / Description</label>
                                <Input
                                    placeholder="Ex: Vidange huile 5W30 + filtre"
                                    value={form.notes}
                                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                                    className="h-11 rounded-xl border-gray-200"
                                />
                            </div>
                        </div>
                        <div className="flex justify-end gap-3 pt-2">
                            <Button variant="outline" onClick={() => setShowForm(false)} className="h-10 px-4 rounded-xl font-semibold">
                                Annuler
                            </Button>
                            <Button
                                onClick={handleCreate}
                                disabled={actionLoading === "create"}
                                className="h-10 px-5 rounded-xl bg-gray-900 hover:bg-black text-white font-semibold gap-2"
                            >
                                {actionLoading === "create" ? "Création..." : "Créer le rappel"}
                            </Button>
                        </div>
                    </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Calendar */}
                    <div className="lg:col-span-2 bg-white rounded-2xl p-4 sm:p-6 border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)]">
                        <div className="flex items-center justify-between mb-5">
                            <button
                                type="button"
                                onClick={handlePrevMonth}
                                aria-label="Mois précédent"
                                className="h-11 w-11 sm:h-10 sm:w-10 flex items-center justify-center rounded-xl hover:bg-gray-100 active:bg-gray-200 transition-colors cursor-pointer"
                            >
                                <ChevronLeft className="h-5 w-5 text-gray-600" />
                            </button>
                            <h2 className="text-base sm:text-lg font-bold text-gray-900">
                                {MONTHS_FR[currentMonth]} {currentYear}
                            </h2>
                            <button
                                type="button"
                                onClick={handleNextMonth}
                                aria-label="Mois suivant"
                                className="h-11 w-11 sm:h-10 sm:w-10 flex items-center justify-center rounded-xl hover:bg-gray-100 active:bg-gray-200 transition-colors cursor-pointer"
                            >
                                <ChevronRight className="h-5 w-5 text-gray-600" />
                            </button>
                        </div>

                        {/* Day Headers */}
                        <div className="grid grid-cols-7 gap-1 mb-1">
                            {DAYS_FR.map((d) => (
                                <div key={d} className="text-center text-[11px] font-bold text-gray-400 py-1.5">{d}</div>
                            ))}
                        </div>

                        {/* Day Grid */}
                        <div className="grid grid-cols-7 gap-1">
                            {Array.from({ length: startOffset }, (_, i) => (
                                <div key={`empty-${i}`} className="h-11 sm:h-14 lg:h-16" />
                            ))}
                            {Array.from({ length: daysInMonth }, (_, i) => {
                                const day = i + 1;
                                const dayReminders = remindersByDay[day] || [];
                                const isTodayCell = isToday(day);
                                const isSelected = selectedDay === day;

                                return (
                                    <button
                                        key={day}
                                        type="button"
                                        onClick={() => setSelectedDay(isSelected ? null : day)}
                                        className={`h-11 sm:h-14 lg:h-16 rounded-xl text-sm font-semibold transition-all relative flex flex-col items-center justify-center gap-0.5 cursor-pointer ${isSelected
                                            ? "bg-primary text-white shadow-sm"
                                            : isTodayCell
                                                ? "bg-primary/10 text-primary ring-2 ring-primary/30"
                                                : dayReminders.length > 0
                                                    ? "bg-gray-50 text-gray-900 hover:bg-gray-100"
                                                    : "text-gray-700 hover:bg-gray-50"
                                            }`}
                                    >
                                        <span className="text-sm">{day}</span>
                                        {dayReminders.length > 0 && (
                                            <div className="flex gap-0.5">
                                                {dayReminders.slice(0, 3).map((r, idx) => (
                                                    <span
                                                        key={idx}
                                                        className={`h-1.5 w-1.5 rounded-full ${isSelected ? "bg-white/80" : (STATUS_STYLES[r.status]?.dot || "bg-gray-400")
                                                            }`}
                                                    />
                                                ))}
                                                {dayReminders.length > 3 && (
                                                    <span className={`text-[9px] font-bold ${isSelected ? "text-white/70" : "text-gray-400"}`}>
                                                        +{dayReminders.length - 3}
                                                    </span>
                                                )}
                                            </div>
                                        )}
                                    </button>
                                );
                            })}
                        </div>

                        {/* Legend */}
                        <div className="flex flex-wrap gap-4 mt-4 pt-3 border-t border-gray-100">
                            {Object.entries(STATUS_STYLES).map(([label, style]) => (
                                <div key={label} className="flex items-center gap-1.5 text-[11px] text-gray-500">
                                    <span className={`h-2 w-2 rounded-full ${style.dot}`} />
                                    {label}
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Right Sidebar */}
                    <div className="space-y-5">
                        {/* Filters */}
                        <div className="bg-white rounded-2xl p-4 border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] space-y-3">
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                                <Input
                                    placeholder="Rechercher client, plaque..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="h-10 pl-9 rounded-xl border-gray-200 text-sm"
                                />
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                                {["all", "À venir", "Envoyé", "Effectué", "Expiré"].map((s) => (
                                    <button
                                        key={s}
                                        onClick={() => { setStatusFilter(s); setSelectedDay(null); }}
                                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${statusFilter === s
                                            ? "bg-primary text-white"
                                            : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                                            }`}
                                    >
                                        {s === "all" ? "Tous" : s}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Info */}
                        <div className="text-xs text-gray-500 font-semibold px-1">
                            {selectedDay !== null
                                ? `📅 ${selectedDay} ${MONTHS_FR[currentMonth]} — ${searchedReminders.length} rappel(s)`
                                : `${searchedReminders.length} rappel(s) en ${MONTHS_FR[currentMonth]}`}
                        </div>
                    </div>
                </div>

                {/* Reminders List */}
                <div className="space-y-3">
                    {loading ? (
                        <div className="text-center py-12 text-gray-400 text-sm">Chargement des rappels...</div>
                    ) : searchedReminders.length === 0 ? (
                        <div className="bg-white rounded-2xl border border-gray-200/80 p-10 text-center shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)]">
                            <Calendar className="h-10 w-10 text-gray-300 mx-auto mb-3" />
                            <p className="text-sm font-semibold text-gray-500">Aucun rappel trouvé</p>
                            <p className="text-xs text-gray-400 mt-1">
                                {selectedDay !== null
                                    ? "Aucun rappel planifié pour cette date."
                                    : "Ajoutez un premier rappel d'entretien pour commencer."}
                            </p>
                        </div>
                    ) : (
                        searchedReminders.map((reminder) => {
                            const style = STATUS_STYLES[reminder.status] || STATUS_STYLES["À venir"];
                            const dueDate = new Date(reminder.dueDate);
                            const isPast = dueDate < today && reminder.status === "À venir";
                            const hasEmail = !!reminder.vehicle.owner.email;

                            return (
                                <div
                                    key={reminder.id}
                                    className={`bg-white rounded-2xl border border-gray-200/80 p-4 sm:p-5 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] ${isPast ? "ring-2 ring-red-200" : ""
                                        }`}
                                >
                                    <div className="flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
                                        <div className="flex items-start gap-3 flex-1 min-w-0">
                                            <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${style.bg} border`}>
                                                {isPast ? (
                                                    <AlertTriangle className={`h-5 w-5 text-red-500`} />
                                                ) : (
                                                    <Clock className={`h-5 w-5 ${style.text}`} />
                                                )}
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <span className="text-sm font-bold text-gray-900">{reminder.type}</span>
                                                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border ${style.bg} ${style.text}`}>
                                                        <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
                                                        {isPast ? "En retard" : reminder.status}
                                                    </span>
                                                </div>
                                                <div className="flex items-center gap-2 mt-1 text-xs text-gray-500 flex-wrap">
                                                    <span className="flex items-center gap-1">
                                                        <Car className="h-3 w-3" />
                                                        {reminder.vehicle.brand} {reminder.vehicle.model}
                                                    </span>
                                                    <span className="font-mono text-primary font-bold">{reminder.vehicle.plate}</span>
                                                    <span>• {reminder.vehicle.owner.name}</span>
                                                </div>
                                                <div className="flex items-center gap-3 mt-1.5 text-xs text-gray-500 flex-wrap">
                                                    <span>📅 {dueDate.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short", year: "numeric" })} à {dueDate.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}</span>
                                                    {reminder.dueMileage && <span>🛣️ {reminder.dueMileage.toLocaleString("fr-FR")} km</span>}
                                                    {reminder.emailSentAt && (
                                                        <span className="text-emerald-600 font-semibold">
                                                            ✉️ Email envoyé le {new Date(reminder.emailSentAt).toLocaleDateString("fr-FR")}
                                                        </span>
                                                    )}
                                                </div>
                                                {reminder.notes && (
                                                    <p className="text-[11px] text-gray-400 mt-1 italic">{reminder.notes}</p>
                                                )}
                                            </div>
                                        </div>

                                        {/* Actions */}
                                        <div className="flex flex-wrap items-center gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-gray-100">
                                            {reminder.status !== "Effectué" && hasEmail && (
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() => handleSendEmail(reminder.id)}
                                                    disabled={actionLoading === reminder.id}
                                                    className="h-10 lg:h-9 px-3.5 rounded-xl text-xs font-semibold gap-1.5 border-gray-200 cursor-pointer"
                                                    title="Envoyer un email de rappel"
                                                >
                                                    <Envelope className="h-3.5 w-3.5" />
                                                    Email
                                                </Button>
                                            )}
                                            {reminder.status !== "Effectué" && (
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() => handleMarkDone(reminder.id)}
                                                    disabled={actionLoading === reminder.id}
                                                    className="h-10 lg:h-9 px-3.5 rounded-xl text-xs font-semibold gap-1.5 border-emerald-200 text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                                                    title="Marquer comme effectué"
                                                >
                                                    <CheckCircle className="h-3.5 w-3.5" />
                                                    Fait
                                                </Button>
                                            )}
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() => handleDelete(reminder.id)}
                                                disabled={actionLoading === reminder.id}
                                                aria-label="Supprimer le rappel"
                                                className="h-10 w-10 lg:h-9 lg:w-9 p-0 rounded-xl border-red-200 text-red-500 hover:bg-red-50 cursor-pointer"
                                                title="Supprimer"
                                            >
                                                <Trash className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>

                <DeleteConfirmDialog
                    isOpen={!!deleteTargetId}
                    onClose={() => setDeleteTargetId(null)}
                    onConfirm={confirmDelete}
                    title="Supprimer le rappel"
                    description="Supprimer définitivement ce rappel d'entretien ?"
                />
            </div>
        );
    }
