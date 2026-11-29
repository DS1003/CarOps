"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FieldError } from "@/components/ui/field-error";
import { PaymentMethodSelector } from "@/components/ui/payment-method-selector";
import { FieldErrors, errorInputClass, isValidPhone } from "@/lib/form-validation";
import {
    ArrowLeft,
    ArrowRight,
    Car,
    Settings2,
    FileText,
    Users,
    Search,
    Plus,
    Minus,
    CheckCircle,
    ShieldCheck,
    Banknote,
    Box,
    Trash,
    Loader,
} from "reicon-react";
import { createIntervention } from "@/app/actions/interventions";
import { createClient } from "@/app/actions/clients";
import { createVehicleQuick } from "@/app/actions/vehicles";
import { cn } from "@/lib/utils";

const PAYMENT_METHODS = [
    { id: "Espèces", label: "Espèces" },
    { id: "Wave", label: "Wave" },
    { id: "Orange Money", label: "Orange Money" },
    { id: "CB", label: "Carte Bancaire" },
    { id: "Virement", label: "Virement" },
    { id: "Chèque", label: "Chèque" },
];

const getDefaultDateTimeLocal = () => {
    const now = new Date();
    const offset = now.getTimezoneOffset() * 60000;
    return new Date(now.getTime() - offset).toISOString().slice(0, 16);
};

export function NewInterventionForm({
    clients: initialClients,
    vehicles: initialVehicles,
    services: initialServices,
    products: initialProducts,
    preSelectedClientId,
}: {
    clients: any[];
    vehicles: any[];
    services: any[];
    products: any[];
    preSelectedClientId?: string;
}) {
    const router = useRouter();
    const [step, setStep] = useState(preSelectedClientId ? 2 : 1);
    const [isLoading, setIsLoading] = useState(false);
    const [clients, setClients] = useState(initialClients);
    const [vehicles, setVehicles] = useState(initialVehicles);
    const services = initialServices;
    const products = initialProducts;

    // Form Data
    const [formData, setFormData] = useState({
        clientId: preSelectedClientId || "",
        vehicleId: "",
        selectedServices: [] as string[],
        addedProducts: [] as { id: string; name: string; price: number; quantity: number }[],
        symptoms: "",
        dateIn: getDefaultDateTimeLocal(),
        condition: "Bon état",
        cleanliness: "Propre",
        fuelLevel: "50%",
        paymentMethod: "Espèces",
        paymentStatus: "À la livraison",
    });

    // Validation Errors
    const [clientErrors, setClientErrors] = useState<FieldErrors<"name" | "phone">>({});
    const [vehicleErrors, setVehicleErrors] = useState<FieldErrors<"brand" | "model" | "plate">>({});
    const [step3Errors, setStep3Errors] = useState<FieldErrors<"services" | "symptoms">>({});

    // Quick Creation States
    const [showNewClientForm, setShowNewClientForm] = useState(false);
    const [newClient, setNewClient] = useState({ name: "", phone: "", address: "" });
    const [showNewVehicleForm, setShowNewVehicleForm] = useState(false);
    const [newVehicle, setNewVehicle] = useState({
        brand: "",
        model: "",
        plate: "",
        color: "Blanche",
        year: new Date().getFullYear(),
        type: "Berline",
        mileage: 0,
    });

    // Search & Filter States
    const [clientSearch, setClientSearch] = useState("");
    const [vehicleSearch, setVehicleSearch] = useState("");
    const [serviceSearch, setServiceSearch] = useState("");
    const [serviceCategory, setServiceCategory] = useState("ALL");
    const [productSearch, setProductSearch] = useState("");

    const serviceCategories = useMemo(() => {
        const cats = Array.from(new Set(services.map((s) => s.category).filter(Boolean)));
        return ["ALL", ...cats];
    }, [services]);

    const filteredServices = useMemo(() => {
        const q = serviceSearch.toLowerCase().trim();
        return services.filter((s) => {
            const matchesCat = serviceCategory === "ALL" || s.category === serviceCategory;
            const matchesQ = !q || s.name.toLowerCase().includes(q) || (s.category || "").toLowerCase().includes(q);
            return matchesCat && matchesQ;
        });
    }, [services, serviceSearch, serviceCategory]);

    const filteredProducts = useMemo(() => {
        const q = productSearch.toLowerCase().trim();
        if (!q) return products;
        return products.filter(
            (p) => p.name.toLowerCase().includes(q) || (p.category || "").toLowerCase().includes(q)
        );
    }, [products, productSearch]);

    const filteredClients = useMemo(() => {
        const q = clientSearch.toLowerCase().trim();
        if (!q) return clients;
        return clients.filter(
            (c) =>
                c.name.toLowerCase().includes(q) ||
                (c.phone || "").toLowerCase().includes(q) ||
                (c.email || "").toLowerCase().includes(q)
        );
    }, [clients, clientSearch]);

    const clientVehicles = useMemo(() => {
        const ownersVehicles = vehicles.filter((v) => v.ownerId === formData.clientId);
        const q = vehicleSearch.toLowerCase().trim();
        if (!q) return ownersVehicles;
        return ownersVehicles.filter(
            (v) =>
                v.brand.toLowerCase().includes(q) ||
                v.model.toLowerCase().includes(q) ||
                v.plate.toLowerCase().includes(q)
        );
    }, [vehicles, formData.clientId, vehicleSearch]);

    const selectedClient = useMemo(
        () => clients.find((c) => c.id === formData.clientId),
        [clients, formData.clientId]
    );
    const selectedVehicle = useMemo(
        () => vehicles.find((v) => v.id === formData.vehicleId),
        [vehicles, formData.vehicleId]
    );

    const selectedServicesData = useMemo(
        () => services.filter((s) => formData.selectedServices.includes(s.name)),
        [services, formData.selectedServices]
    );

    const totalCost = useMemo(() => {
        const servicesTotal = selectedServicesData.reduce((acc, s) => acc + (Number(s.price) || 0), 0);
        const productsTotal = formData.addedProducts.reduce(
            (acc, p) => acc + (Number(p.price) || 0) * p.quantity,
            0
        );
        return servicesTotal + productsTotal;
    }, [selectedServicesData, formData.addedProducts]);

    const toggleService = (serviceName: string) => {
        setStep3Errors((prev) => ({ ...prev, services: undefined }));
        setFormData((prev) => {
            const isSelected = prev.selectedServices.includes(serviceName);
            return {
                ...prev,
                selectedServices: isSelected
                    ? prev.selectedServices.filter((s) => s !== serviceName)
                    : [...prev.selectedServices, serviceName],
            };
        });
    };

    const addProduct = (product: any) => {
        setFormData((prev) => {
            const existing = prev.addedProducts.find((p) => p.id === product.id);
            if (existing) {
                if (existing.quantity >= product.stock) return prev;
                return {
                    ...prev,
                    addedProducts: prev.addedProducts.map((p) =>
                        p.id === product.id ? { ...p, quantity: p.quantity + 1 } : p
                    ),
                };
            }
            return {
                ...prev,
                addedProducts: [
                    ...prev.addedProducts,
                    { id: product.id, name: product.name, price: product.price, quantity: 1 },
                ],
            };
        });
    };

    const removeProduct = (id: string) => {
        setFormData((prev) => ({
            ...prev,
            addedProducts: prev.addedProducts.filter((p) => p.id !== id),
        }));
    };

    const updateProductQty = (id: string, delta: number) => {
        const stockLimit = products.find((pr) => pr.id === id)?.stock ?? 999;
        setFormData((prev) => ({
            ...prev,
            addedProducts: prev.addedProducts.map((p) =>
                p.id === id
                    ? { ...p, quantity: Math.min(stockLimit, Math.max(1, p.quantity + delta)) }
                    : p
            ),
        }));
    };

    const handleQuickClientCreate = async () => {
        const next: FieldErrors<"name" | "phone"> = {};
        if (!newClient.name.trim()) next.name = "Le nom complet est requis.";
        if (!newClient.phone.trim()) next.phone = "Le numéro de téléphone est requis.";
        else if (!isValidPhone(newClient.phone)) next.phone = "Numéro de téléphone invalide.";
        setClientErrors(next);
        if (Object.keys(next).length > 0) return;

        setIsLoading(true);
        const result = await createClient({ ...newClient, city: "Dakar", email: "" });
        if (result.success && result.data) {
            setClients([result.data, ...clients]);
            setFormData({ ...formData, clientId: result.data.id, vehicleId: "" });
            setNewClient({ name: "", phone: "", address: "" });
            setShowNewClientForm(false);
        } else {
            alert(result.error || "Erreur lors de la création du client");
        }
        setIsLoading(false);
    };

    const handleQuickVehicleCreate = async () => {
        const next: FieldErrors<"brand" | "model" | "plate"> = {};
        if (!newVehicle.brand.trim()) next.brand = "La marque est requise.";
        if (!newVehicle.model.trim()) next.model = "Le modèle est requis.";
        if (!newVehicle.plate.trim()) next.plate = "L'immatriculation est requise.";
        setVehicleErrors(next);
        if (Object.keys(next).length > 0) return;

        setIsLoading(true);
        const result = await createVehicleQuick({ ...newVehicle, ownerId: formData.clientId });
        if (result.success && result.data) {
            setVehicles([result.data, ...vehicles]);
            setFormData({ ...formData, vehicleId: result.data.id });
            setNewVehicle({
                brand: "",
                model: "",
                plate: "",
                color: "Blanche",
                year: new Date().getFullYear(),
                type: "Berline",
                mileage: 0,
            });
            setShowNewVehicleForm(false);
        } else {
            alert(result.error || "Erreur lors de l'ajout du véhicule");
        }
        setIsLoading(false);
    };

    const handleValidateStep3 = () => {
        const next: FieldErrors<"services" | "symptoms"> = {};
        if (formData.selectedServices.length === 0) {
            next.services = "Sélectionnez au moins un service.";
        }
        if (!formData.symptoms.trim()) {
            next.symptoms = "Décrivez les symptômes ou la demande client.";
        }
        setStep3Errors(next);
        if (Object.keys(next).length > 0) return;
        setStep(4);
    };

    const handleSubmit = async () => {
        setIsLoading(true);
        const result = await createIntervention({
            ...formData,
            cost: totalCost,
        });
        if (result.success) {
            const path = window.location.pathname;
            if (path.includes("/admin")) router.push("/admin/intervention");
            else if (path.includes("/secretaire")) router.push("/secretaire/intervention");
            else router.push("/reception/intervention");
        } else {
            alert(result.error || "Erreur lors de la création de l'intervention");
            setIsLoading(false);
        }
    };

    const steps = [
        { id: 1, label: "Client", icon: Users },
        { id: 2, label: "Véhicule", icon: Car },
        { id: 3, label: "Services", icon: Settings2 },
        { id: 4, label: "Paiement", icon: Banknote },
    ];

    return (
        <div className="space-y-6 pb-16">
            {/* Header & Stepper */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={() => (step > 1 ? setStep(step - 1) : router.back())}
                        className="h-10 w-10 rounded-xl border-gray-200 bg-white shrink-0"
                    >
                        <ArrowLeft className="h-4 w-4" />
                    </Button>
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
                            Nouvelle Intervention
                        </h1>
                        <p className="text-sm text-gray-500">
                            Étape {step}/4 —{" "}
                            {step === 1
                                ? "Sélection ou création du client"
                                : step === 2
                                  ? "Véhicule & audit de réception"
                                  : step === 3
                                    ? "Prestations, pièces et symptômes"
                                    : "Récapitulatif & règlement"}
                        </p>
                    </div>
                </div>

                {/* Stepper */}
                <div className="flex items-center gap-1.5 bg-white p-1.5 rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] overflow-x-auto self-start lg:self-auto max-w-full">
                    {steps.map((s) => {
                        const isCurrent = step === s.id;
                        const isDone = step > s.id;
                        return (
                            <button
                                key={s.id}
                                type="button"
                                disabled={!isDone}
                                onClick={() => isDone && setStep(s.id)}
                                className={cn(
                                    "h-9 px-3.5 rounded-xl flex items-center gap-2 text-xs font-semibold transition-all whitespace-nowrap",
                                    isCurrent
                                        ? "bg-gray-900 text-white shadow-xs"
                                        : isDone
                                          ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                                          : "text-gray-400 cursor-default"
                                )}
                            >
                                <s.icon className="h-3.5 w-3.5" />
                                <span>{s.label}</span>
                                {isDone && <CheckCircle className="h-3.5 w-3.5" />}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* STEP 1: CLIENT */}
            {step === 1 && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] p-6 flex flex-col justify-between">
                        <div>
                            <div className="h-11 w-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-4">
                                <Users className="h-5 w-5" />
                            </div>
                            <h2 className="text-base font-bold text-gray-900">Identité du Client</h2>
                            <p className="text-xs text-gray-500 mt-1.5 leading-relaxed">
                                Sélectionnez un client existant dans le répertoire ou créez une fiche rapide en un clic pour démarrer l&apos;intervention.
                            </p>
                        </div>

                        {selectedClient && (
                            <div className="mt-6 p-4 rounded-xl bg-emerald-50/70 border border-emerald-200">
                                <div className="text-[11px] font-semibold text-emerald-700 uppercase tracking-wider">
                                    Client sélectionné
                                </div>
                                <div className="text-sm font-bold text-gray-900 mt-0.5">{selectedClient.name}</div>
                                <div className="text-xs text-gray-600">{selectedClient.phone}</div>
                            </div>
                        )}
                    </div>

                    <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] p-5 sm:p-6 space-y-5">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <h3 className="text-base font-bold text-gray-900">
                                Répertoire Client ({filteredClients.length})
                            </h3>
                            {!showNewClientForm && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setShowNewClientForm(true)}
                                    className="h-10 rounded-xl border-dashed border-gray-300 hover:border-primary hover:text-primary text-xs font-semibold gap-2"
                                >
                                    <Plus className="h-4 w-4" /> Nouveau client
                                </Button>
                            )}
                        </div>

                        {showNewClientForm ? (
                            <div className="p-4 sm:p-5 bg-gray-50/70 rounded-2xl border border-gray-200/80 space-y-4">
                                <h4 className="text-sm font-bold text-gray-900">Création rapide de client</h4>
                                <div className="grid sm:grid-cols-2 gap-4">
                                    <div className="space-y-1.5">
                                        <label className="text-xs font-semibold text-gray-600">Nom complet *</label>
                                        <Input
                                            value={newClient.name}
                                            onChange={(e) => {
                                                setNewClient({ ...newClient, name: e.target.value });
                                                if (clientErrors.name) setClientErrors({ ...clientErrors, name: undefined });
                                            }}
                                            placeholder="Ex: Moussa Diop"
                                            className={`h-11 rounded-xl bg-white border-gray-200 ${errorInputClass(clientErrors.name)}`}
                                        />
                                        <FieldError message={clientErrors.name} />
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="text-xs font-semibold text-gray-600">Téléphone *</label>
                                        <Input
                                            value={newClient.phone}
                                            onChange={(e) => {
                                                setNewClient({ ...newClient, phone: e.target.value });
                                                if (clientErrors.phone) setClientErrors({ ...clientErrors, phone: undefined });
                                            }}
                                            placeholder="77 000 00 00"
                                            className={`h-11 rounded-xl bg-white border-gray-200 ${errorInputClass(clientErrors.phone)}`}
                                        />
                                        <FieldError message={clientErrors.phone} />
                                    </div>
                                    <div className="sm:col-span-2 space-y-1.5">
                                        <label className="text-xs font-semibold text-gray-600">Adresse (optionnel)</label>
                                        <Input
                                            value={newClient.address}
                                            onChange={(e) => setNewClient({ ...newClient, address: e.target.value })}
                                            placeholder="Quartier, rue..."
                                            className="h-11 rounded-xl bg-white border-gray-200"
                                        />
                                    </div>
                                </div>
                                <div className="flex justify-end gap-2 pt-2">
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        onClick={() => {
                                            setShowNewClientForm(false);
                                            setClientErrors({});
                                        }}
                                        className="h-10 rounded-xl"
                                    >
                                        Annuler
                                    </Button>
                                    <Button
                                        type="button"
                                        disabled={isLoading}
                                        onClick={handleQuickClientCreate}
                                        className="h-10 px-5 rounded-xl bg-primary hover:bg-primary/90 text-white font-semibold gap-2"
                                    >
                                        {isLoading ? <Loader className="h-4 w-4 animate-spin" /> : "Valider & Choisir"}
                                    </Button>
                                </div>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                <div className="relative">
                                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
                                    <Input
                                        value={clientSearch}
                                        onChange={(e) => setClientSearch(e.target.value)}
                                        placeholder="Rechercher par nom, téléphone ou email..."
                                        className="pl-10 h-11 rounded-xl bg-gray-50/70 border-gray-200 focus:bg-white"
                                    />
                                </div>

                                <div className="grid gap-2.5 max-h-[380px] overflow-y-auto pr-1">
                                    {filteredClients.length === 0 ? (
                                        <div className="py-10 text-center text-xs text-gray-400">
                                            Aucun client trouvé pour &ldquo;{clientSearch}&rdquo;.
                                        </div>
                                    ) : (
                                        filteredClients.map((client) => {
                                            const isSelected = formData.clientId === client.id;
                                            const vCount = vehicles.filter((v) => v.ownerId === client.id).length;
                                            return (
                                                <button
                                                    key={client.id}
                                                    type="button"
                                                    onClick={() =>
                                                        setFormData({
                                                            ...formData,
                                                            clientId: client.id,
                                                            vehicleId: "",
                                                        })
                                                    }
                                                    className={cn(
                                                        "w-full flex items-center justify-between p-4 rounded-xl border transition-all text-left cursor-pointer",
                                                        isSelected
                                                            ? "border-primary bg-primary/5 ring-1 ring-primary"
                                                            : "border-gray-200/80 bg-gray-50/40 hover:bg-white hover:border-gray-300"
                                                    )}
                                                >
                                                    <div className="flex items-center gap-3.5 min-w-0">
                                                        <div
                                                            className={cn(
                                                                "h-10 w-10 rounded-xl flex items-center justify-center font-bold text-sm shrink-0",
                                                                isSelected
                                                                    ? "bg-primary text-white"
                                                                    : "bg-white text-gray-600 border border-gray-200"
                                                            )}
                                                        >
                                                            {client.name?.[0] || "C"}
                                                        </div>
                                                        <div className="min-w-0">
                                                            <div className="font-bold text-sm text-gray-900 truncate">
                                                                {client.name}
                                                            </div>
                                                            <div className="text-xs text-gray-500">
                                                                {client.phone} • {vCount} véhicule(s)
                                                            </div>
                                                        </div>
                                                    </div>
                                                    {isSelected && <CheckCircle className="h-5 w-5 text-primary shrink-0" />}
                                                </button>
                                            );
                                        })
                                    )}
                                </div>
                            </div>
                        )}

                        <div className="pt-4 border-t border-gray-100 flex justify-end">
                            <Button
                                type="button"
                                disabled={!formData.clientId || showNewClientForm}
                                onClick={() => setStep(2)}
                                className="h-11 px-6 rounded-xl bg-gray-900 hover:bg-black text-white font-semibold gap-2"
                            >
                                Continuer <ArrowRight className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>
                </div>
            )}

            {/* STEP 2: VEHICLE & AUDIT */}
            {step === 2 && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] p-6 space-y-5 h-fit">
                        <div>
                            <div className="h-11 w-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-4">
                                <Car className="h-5 w-5" />
                            </div>
                            <h2 className="text-base font-bold text-gray-900">Véhicule & Audit</h2>
                            <p className="text-xs text-gray-500 mt-1.5 leading-relaxed">
                                Sélectionnez ou ajoutez le véhicule du client puis renseignez son état à la réception.
                            </p>
                        </div>

                        <div className="p-4 rounded-xl bg-gray-50 border border-gray-200/80">
                            <div className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Client</div>
                            <div className="text-sm font-bold text-gray-900 mt-0.5">{selectedClient?.name}</div>
                            <div className="text-xs text-gray-500">{selectedClient?.phone}</div>
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-gray-600">Date et heure d&apos;entrée</label>
                            <Input
                                type="datetime-local"
                                value={formData.dateIn}
                                onChange={(e) => setFormData({ ...formData, dateIn: e.target.value })}
                                className="h-10 rounded-xl bg-gray-50/70 border-gray-200"
                            />
                        </div>
                    </div>

                    <div className="lg:col-span-2 space-y-6">
                        <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] p-5 sm:p-6 space-y-5">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <h3 className="text-base font-bold text-gray-900">
                                    Véhicules du client ({clientVehicles.length})
                                </h3>
                                {!showNewVehicleForm && (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => setShowNewVehicleForm(true)}
                                        className="h-10 rounded-xl border-dashed border-gray-300 hover:border-primary hover:text-primary text-xs font-semibold gap-2"
                                    >
                                        <Plus className="h-4 w-4" /> Ajouter un véhicule
                                    </Button>
                                )}
                            </div>

                            {showNewVehicleForm ? (
                                <div className="p-4 sm:p-5 bg-gray-50/70 rounded-2xl border border-gray-200/80 space-y-4">
                                    <h4 className="text-sm font-bold text-gray-900">Nouveau véhicule</h4>
                                    <div className="grid sm:grid-cols-2 gap-4">
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-semibold text-gray-600">Marque *</label>
                                            <Input
                                                value={newVehicle.brand}
                                                onChange={(e) => {
                                                    setNewVehicle({ ...newVehicle, brand: e.target.value });
                                                    if (vehicleErrors.brand) setVehicleErrors({ ...vehicleErrors, brand: undefined });
                                                }}
                                                placeholder="Ex: Renault"
                                                className={`h-11 rounded-xl bg-white border-gray-200 ${errorInputClass(vehicleErrors.brand)}`}
                                            />
                                            <FieldError message={vehicleErrors.brand} />
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-semibold text-gray-600">Modèle *</label>
                                            <Input
                                                value={newVehicle.model}
                                                onChange={(e) => {
                                                    setNewVehicle({ ...newVehicle, model: e.target.value });
                                                    if (vehicleErrors.model) setVehicleErrors({ ...vehicleErrors, model: undefined });
                                                }}
                                                placeholder="Ex: Clio V"
                                                className={`h-11 rounded-xl bg-white border-gray-200 ${errorInputClass(vehicleErrors.model)}`}
                                            />
                                            <FieldError message={vehicleErrors.model} />
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-semibold text-gray-600">Immatriculation *</label>
                                            <Input
                                                value={newVehicle.plate}
                                                onChange={(e) => {
                                                    setNewVehicle({ ...newVehicle, plate: e.target.value.toUpperCase() });
                                                    if (vehicleErrors.plate) setVehicleErrors({ ...vehicleErrors, plate: undefined });
                                                }}
                                                placeholder="AA-123-BB"
                                                className={`h-11 rounded-xl bg-white border-gray-200 font-mono ${errorInputClass(vehicleErrors.plate)}`}
                                            />
                                            <FieldError message={vehicleErrors.plate} />
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-semibold text-gray-600">Kilométrage</label>
                                            <Input
                                                type="number"
                                                min="0"
                                                value={newVehicle.mileage}
                                                onChange={(e) =>
                                                    setNewVehicle({ ...newVehicle, mileage: parseInt(e.target.value) || 0 })
                                                }
                                                className="h-11 rounded-xl bg-white border-gray-200"
                                            />
                                        </div>
                                    </div>
                                    <div className="flex justify-end gap-2 pt-2">
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            onClick={() => {
                                                setShowNewVehicleForm(false);
                                                setVehicleErrors({});
                                            }}
                                            className="h-10 rounded-xl"
                                        >
                                            Annuler
                                        </Button>
                                        <Button
                                            type="button"
                                            disabled={isLoading}
                                            onClick={handleQuickVehicleCreate}
                                            className="h-10 px-5 rounded-xl bg-primary hover:bg-primary/90 text-white font-semibold gap-2"
                                        >
                                            {isLoading ? <Loader className="h-4 w-4 animate-spin" /> : "Valider le véhicule"}
                                        </Button>
                                    </div>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {clientVehicles.length > 0 && (
                                        <div className="relative">
                                            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
                                            <Input
                                                value={vehicleSearch}
                                                onChange={(e) => setVehicleSearch(e.target.value)}
                                                placeholder="Rechercher une plaque ou un modèle..."
                                                className="pl-10 h-11 rounded-xl bg-gray-50/70 border-gray-200 focus:bg-white"
                                            />
                                        </div>
                                    )}

                                    {clientVehicles.length === 0 ? (
                                        <div className="py-10 text-center border border-dashed border-gray-200 rounded-xl space-y-2">
                                            <Car className="h-8 w-8 text-gray-300 mx-auto" />
                                            <p className="text-xs text-gray-500">
                                                Aucun véhicule enregistré pour ce client. Ajoutez-en un ci-dessus.
                                            </p>
                                        </div>
                                    ) : (
                                        <div className="grid sm:grid-cols-2 gap-3">
                                            {clientVehicles.map((v) => {
                                                const isSelected = formData.vehicleId === v.id;
                                                return (
                                                    <button
                                                        key={v.id}
                                                        type="button"
                                                        onClick={() => setFormData({ ...formData, vehicleId: v.id })}
                                                        className={cn(
                                                            "flex items-center justify-between gap-3 p-4 rounded-xl border transition-all text-left cursor-pointer",
                                                            isSelected
                                                                ? "border-primary bg-primary/5 ring-1 ring-primary"
                                                                : "border-gray-200/80 bg-gray-50/40 hover:bg-white hover:border-gray-300"
                                                        )}
                                                    >
                                                        <div className="flex items-center gap-3 min-w-0">
                                                            <div
                                                                className={cn(
                                                                    "h-10 w-10 rounded-xl flex items-center justify-center shrink-0",
                                                                    isSelected
                                                                        ? "bg-primary text-white"
                                                                        : "bg-white text-gray-500 border border-gray-200"
                                                                )}
                                                            >
                                                                <Car className="h-5 w-5" />
                                                            </div>
                                                            <div className="min-w-0">
                                                                <div className="font-bold text-sm text-gray-900 truncate">
                                                                    {v.brand} {v.model}
                                                                </div>
                                                                <span className="inline-block mt-0.5 px-2 py-0.5 bg-gray-900 text-white text-[10px] font-bold rounded">
                                                                    {v.plate}
                                                                </span>
                                                            </div>
                                                        </div>
                                                        {isSelected && <CheckCircle className="h-5 w-5 text-primary shrink-0" />}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Reception Audit */}
                        <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] p-5 sm:p-6 space-y-5">
                            <div className="flex items-center gap-2.5">
                                <div className="h-9 w-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                                    <ShieldCheck className="h-4 w-4" />
                                </div>
                                <h3 className="text-base font-bold text-gray-900">Expertise Réception</h3>
                            </div>

                            <div className="grid sm:grid-cols-3 gap-4">
                                <div className="space-y-2">
                                    <label className="text-xs font-semibold text-gray-600">État carrosserie</label>
                                    <div className="grid grid-cols-2 gap-1.5 p-1 bg-gray-100 rounded-xl">
                                        {["Bon état", "Endommagé"].map((opt) => (
                                            <button
                                                key={opt}
                                                type="button"
                                                onClick={() => setFormData({ ...formData, condition: opt })}
                                                className={cn(
                                                    "py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer",
                                                    formData.condition === opt
                                                        ? "bg-gray-900 text-white shadow-xs"
                                                        : "text-gray-600 hover:text-gray-900"
                                                )}
                                            >
                                                {opt}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-xs font-semibold text-gray-600">Propreté</label>
                                    <div className="grid grid-cols-2 gap-1.5 p-1 bg-gray-100 rounded-xl">
                                        {["Propre", "Sale"].map((opt) => (
                                            <button
                                                key={opt}
                                                type="button"
                                                onClick={() => setFormData({ ...formData, cleanliness: opt })}
                                                className={cn(
                                                    "py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer",
                                                    formData.cleanliness === opt
                                                        ? "bg-gray-900 text-white shadow-xs"
                                                        : "text-gray-600 hover:text-gray-900"
                                                )}
                                            >
                                                {opt}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-xs font-semibold text-gray-600">Niveau carburant</label>
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 bg-gray-100 rounded-xl">
                                        {["0%", "25%", "50%", "100%"].map((opt) => (
                                            <button
                                                key={opt}
                                                type="button"
                                                onClick={() => setFormData({ ...formData, fuelLevel: opt })}
                                                className={cn(
                                                    "py-2.5 sm:py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer",
                                                    formData.fuelLevel === opt
                                                        ? "bg-primary text-white shadow-xs"
                                                        : "text-gray-600 hover:text-gray-900"
                                                )}
                                            >
                                                {opt === "0%" ? "R" : opt === "100%" ? "P" : opt}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            <div className="pt-4 border-t border-gray-100 flex justify-between">
                                <Button
                                    type="button"
                                    variant="ghost"
                                    onClick={() => setStep(1)}
                                    className="h-11 rounded-xl font-semibold"
                                >
                                    Précédent
                                </Button>
                                <Button
                                    type="button"
                                    disabled={!formData.vehicleId || showNewVehicleForm}
                                    onClick={() => setStep(3)}
                                    className="h-11 px-6 rounded-xl bg-gray-900 hover:bg-black text-white font-semibold gap-2"
                                >
                                    Continuer <ArrowRight className="h-4 w-4" />
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* STEP 3: SERVICES & PIÈCES */}
            {step === 3 && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2 space-y-6">
                        {/* Services */}
                        <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] p-5 sm:p-6 space-y-4">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <h3 className="text-base font-bold text-gray-900">
                                    Catalogue des Services *
                                </h3>
                                <div className="relative w-full sm:w-60">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-3.5 w-3.5" />
                                    <Input
                                        placeholder="Rechercher un service..."
                                        value={serviceSearch}
                                        onChange={(e) => setServiceSearch(e.target.value)}
                                        className="pl-8 h-9 text-xs rounded-xl bg-gray-50/70 border-gray-200"
                                    />
                                </div>
                            </div>

                            <div className="flex gap-1.5 overflow-x-auto pb-1">
                                {serviceCategories.map((cat) => (
                                    <button
                                        key={cat}
                                        type="button"
                                        onClick={() => setServiceCategory(cat)}
                                        className={cn(
                                            "px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer",
                                            serviceCategory === cat
                                                ? "bg-gray-900 text-white"
                                                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                                        )}
                                    >
                                        {cat === "ALL" ? "Tous" : cat}
                                    </button>
                                ))}
                            </div>

                            <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3 max-h-[300px] overflow-y-auto pr-1.5 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-gray-200 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-gray-300">
                                {filteredServices.map((s) => {
                                    const isSelected = formData.selectedServices.includes(s.name);
                                    return (
                                        <button
                                            key={s.id}
                                            type="button"
                                            onClick={() => toggleService(s.name)}
                                            className={cn(
                                                "p-4 rounded-xl border text-left transition-all cursor-pointer",
                                                isSelected
                                                    ? "border-primary bg-primary/5 ring-1 ring-primary"
                                                    : "border-gray-200/80 bg-gray-50/40 hover:bg-white hover:border-gray-300"
                                            )}
                                        >
                                            <div className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                                                {s.category}
                                            </div>
                                            <div className="font-bold text-sm text-gray-900 mt-1 line-clamp-2">
                                                {s.name}
                                            </div>
                                            <div className="mt-3 flex items-center justify-between">
                                                <span className="text-xs font-bold text-gray-700">
                                                    {Number(s.price).toLocaleString("fr-FR")} F CFA
                                                </span>
                                                {isSelected && <CheckCircle className="h-4 w-4 text-primary" />}
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                            <FieldError message={step3Errors.services} />
                        </div>

                        {/* Products */}
                        <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] p-5 sm:p-6 space-y-4">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div className="flex items-center gap-2">
                                    <Box className="h-4 w-4 text-primary" />
                                    <h3 className="text-base font-bold text-gray-900">Pièces & Consommables</h3>
                                </div>
                                <div className="relative w-full sm:w-60">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-3.5 w-3.5" />
                                    <Input
                                        placeholder="Rechercher une pièce..."
                                        value={productSearch}
                                        onChange={(e) => setProductSearch(e.target.value)}
                                        className="pl-8 h-9 text-xs rounded-xl bg-gray-50/70 border-gray-200"
                                    />
                                </div>
                            </div>

                            <div className="grid sm:grid-cols-2 gap-2.5 max-h-[260px] overflow-y-auto pr-1.5 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-gray-200 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-gray-300">
                                {filteredProducts.map((p) => (
                                    <button
                                        key={p.id}
                                        type="button"
                                        onClick={() => addProduct(p)}
                                        disabled={p.stock <= 0}
                                        className="flex items-center justify-between p-3.5 rounded-xl bg-gray-50/60 hover:bg-white border border-gray-200/70 transition-all text-left disabled:opacity-50 cursor-pointer"
                                    >
                                        <div className="min-w-0 pr-2">
                                            <div className="font-semibold text-sm text-gray-900 truncate">{p.name}</div>
                                            <div className="text-xs text-gray-500 mt-0.5">
                                                {Number(p.price).toLocaleString("fr-FR")} F CFA •{" "}
                                                <span className={p.stock <= 0 ? "text-rose-600 font-semibold" : ""}>
                                                    Stock: {p.stock}
                                                </span>
                                            </div>
                                        </div>
                                        <div className="h-8 w-8 rounded-lg bg-white border border-gray-200 flex items-center justify-center text-gray-500 shrink-0">
                                            <Plus className="h-4 w-4" />
                                        </div>
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Cart & Symptoms */}
                    <div className="space-y-4 lg:sticky lg:top-4 lg:self-start">
                        <div className="bg-gray-900 rounded-2xl p-4 sm:p-6 text-white space-y-4 shadow-[0_10px_30px_-10px_rgba(17,24,39,0.35)]">
                            <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/10">
                                <div>
                                    <h3 className="text-base font-bold">Récapitulatif</h3>
                                    <p className="text-[11px] text-gray-400">
                                        {formData.selectedServices.length + formData.addedProducts.length} article(s) sélectionné(s)
                                    </p>
                                </div>
                                {(formData.selectedServices.length > 0 || formData.addedProducts.length > 0) && (
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setFormData((prev) => ({
                                                ...prev,
                                                selectedServices: [],
                                                addedProducts: [],
                                            }))
                                        }
                                        className="text-[11px] font-semibold text-gray-400 hover:text-white px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 transition-colors cursor-pointer"
                                    >
                                        Tout vider
                                    </button>
                                )}
                            </div>

                            <div className="space-y-2.5 max-h-[260px] sm:max-h-[300px] overflow-y-auto pr-2 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-white/20 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-white/35">
                                {selectedServicesData.map((s) => (
                                    <div
                                        key={s.name}
                                        className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-white/5 border border-white/5 text-xs"
                                    >
                                        <div className="min-w-0">
                                            <div className="font-semibold text-white truncate">{s.name}</div>
                                            <span className="text-[10px] text-gray-400">Prestation</span>
                                        </div>
                                        <div className="flex items-center gap-2 shrink-0">
                                            <span className="text-gray-200 font-semibold tabular-nums">
                                                {Number(s.price).toLocaleString("fr-FR")} F CFA
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => toggleService(s.name)}
                                                aria-label={`Retirer ${s.name}`}
                                                className="p-1 rounded-lg text-gray-400 hover:text-rose-400 hover:bg-white/10 transition-colors cursor-pointer"
                                            >
                                                <Trash className="h-3.5 w-3.5" />
                                            </button>
                                        </div>
                                    </div>
                                ))}

                                {formData.addedProducts.map((p) => (
                                    <div
                                        key={p.id}
                                        className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-white/5 border border-white/5 text-xs"
                                    >
                                        <div className="min-w-0 space-y-1.5">
                                            <div className="font-semibold text-white truncate">{p.name}</div>
                                            <div className="flex items-center gap-1.5">
                                                <button
                                                    type="button"
                                                    onClick={() => updateProductQty(p.id, -1)}
                                                    aria-label="Diminuer la quantité"
                                                    className="h-8 w-8 sm:h-6 sm:w-6 rounded-md bg-white/10 flex items-center justify-center hover:bg-white/20 transition-colors cursor-pointer"
                                                >
                                                    <Minus className="h-3 w-3" />
                                                </button>
                                                <span className="text-[11px] font-bold min-w-[20px] text-center tabular-nums">
                                                    {p.quantity}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => updateProductQty(p.id, 1)}
                                                    aria-label="Augmenter la quantité"
                                                    className="h-8 w-8 sm:h-6 sm:w-6 rounded-md bg-white/10 flex items-center justify-center hover:bg-white/20 transition-colors cursor-pointer"
                                                >
                                                    <Plus className="h-3 w-3" />
                                                </button>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2 shrink-0">
                                            <span className="text-gray-200 font-semibold tabular-nums">
                                                {(p.price * p.quantity).toLocaleString("fr-FR")} F CFA
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => removeProduct(p.id)}
                                                aria-label={`Retirer ${p.name}`}
                                                className="p-1 rounded-lg text-gray-400 hover:text-rose-400 hover:bg-white/10 transition-colors cursor-pointer"
                                            >
                                                <Trash className="h-3.5 w-3.5" />
                                            </button>
                                        </div>
                                    </div>
                                ))}

                                {formData.selectedServices.length === 0 && formData.addedProducts.length === 0 && (
                                    <p className="text-xs text-gray-400 text-center py-6 border border-dashed border-white/10 rounded-xl">
                                        Aucune prestation ni pièce sélectionnée.
                                    </p>
                                )}
                            </div>

                            <div className="pt-3 border-t border-white/10 space-y-2">
                                <label className="text-xs font-semibold text-gray-300">
                                    Symptômes & Observations *
                                </label>
                                <textarea
                                    value={formData.symptoms}
                                    onChange={(e) => {
                                        setFormData({ ...formData, symptoms: e.target.value });
                                        if (step3Errors.symptoms) {
                                            setStep3Errors({ ...step3Errors, symptoms: undefined });
                                        }
                                    }}
                                    placeholder="Décrivez les problèmes signalés par le client..."
                                    className={cn(
                                        "w-full bg-white/10 border rounded-xl p-3 text-sm text-white placeholder:text-gray-400 min-h-[90px] resize-y focus:outline-none focus:ring-1",
                                        step3Errors.symptoms
                                            ? "border-rose-500 focus:ring-rose-500"
                                            : "border-white/15 focus:border-white/40 focus:ring-white/30"
                                    )}
                                />
                                {step3Errors.symptoms && (
                                    <p className="text-xs text-rose-400 font-medium">{step3Errors.symptoms}</p>
                                )}
                            </div>

                            <div className="pt-3 border-t border-white/10 flex flex-wrap items-baseline justify-between gap-2">
                                <span className="text-xs text-gray-400 font-semibold uppercase tracking-wider">
                                    Total Estimé
                                </span>
                                <span className="text-xl sm:text-2xl font-bold text-white tabular-nums">
                                    {totalCost.toLocaleString("fr-FR")} F CFA
                                </span>
                            </div>
                        </div>

                        <div className="flex flex-col-reverse sm:flex-row justify-between gap-2.5">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setStep(2)}
                                className="h-11 rounded-xl font-semibold sm:w-auto w-full"
                            >
                                Précédent
                            </Button>
                            <Button
                                type="button"
                                onClick={handleValidateStep3}
                                className="flex-1 h-11 rounded-xl bg-gray-900 hover:bg-black text-white font-semibold gap-2"
                            >
                                Valider le dossier <ArrowRight className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>
                </div>
            )}

            {/* STEP 4: VALIDATION & RÈGLEMENT */}
            {step === 4 && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] p-5 sm:p-6 space-y-6">
                        <h3 className="text-base font-bold text-gray-900">Récapitulatif de l&apos;Intervention</h3>

                        <div className="grid sm:grid-cols-2 gap-4">
                            <div className="p-4 rounded-xl bg-gray-50 border border-gray-200/70">
                                <div className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Client</div>
                                <div className="text-sm font-bold text-gray-900 mt-1">{selectedClient?.name}</div>
                                <div className="text-xs text-gray-500">{selectedClient?.phone}</div>
                            </div>
                            <div className="p-4 rounded-xl bg-gray-50 border border-gray-200/70">
                                <div className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Véhicule</div>
                                <div className="text-sm font-bold text-gray-900 mt-1">
                                    {selectedVehicle?.brand} {selectedVehicle?.model}
                                </div>
                                <span className="inline-block mt-1 px-2 py-0.5 bg-gray-900 text-white text-[10px] font-bold rounded">
                                    {selectedVehicle?.plate}
                                </span>
                            </div>
                        </div>

                        <div className="grid grid-cols-3 gap-3">
                            <div className="p-3 rounded-xl bg-gray-50 border border-gray-200/70 text-center">
                                <div className="text-[10px] font-semibold text-gray-400 uppercase">État</div>
                                <div className="text-xs font-bold text-gray-900 mt-0.5">{formData.condition}</div>
                            </div>
                            <div className="p-3 rounded-xl bg-gray-50 border border-gray-200/70 text-center">
                                <div className="text-[10px] font-semibold text-gray-400 uppercase">Propreté</div>
                                <div className="text-xs font-bold text-gray-900 mt-0.5">{formData.cleanliness}</div>
                            </div>
                            <div className="p-3 rounded-xl bg-gray-50 border border-gray-200/70 text-center">
                                <div className="text-[10px] font-semibold text-gray-400 uppercase">Carburant</div>
                                <div className="text-xs font-bold text-gray-900 mt-0.5">{formData.fuelLevel}</div>
                            </div>
                        </div>

                        <div className="bg-gray-900 rounded-2xl p-5 text-white space-y-3">
                            {selectedServicesData.map((s) => (
                                <div key={s.name} className="flex justify-between text-sm">
                                    <span className="font-medium text-gray-200">Prestation : {s.name}</span>
                                    <span className="font-bold tabular-nums">
                                        {Number(s.price).toLocaleString("fr-FR")} F CFA
                                    </span>
                                </div>
                            ))}
                            {formData.addedProducts.map((p) => (
                                <div key={p.id} className="flex justify-between text-sm">
                                    <span className="font-medium text-gray-200">
                                        {p.name} × {p.quantity}
                                    </span>
                                    <span className="font-bold tabular-nums">
                                        {(p.price * p.quantity).toLocaleString("fr-FR")} F CFA
                                    </span>
                                </div>
                            ))}
                            <div className="pt-3 border-t border-white/10 flex justify-between items-baseline">
                                <span className="text-xs text-gray-400 uppercase font-semibold">
                                    Entrée :{" "}
                                    {new Date(formData.dateIn).toLocaleString("fr-FR", {
                                        dateStyle: "short",
                                        timeStyle: "short",
                                    })}
                                </span>
                                <span className="text-2xl font-bold tabular-nums">
                                    {totalCost.toLocaleString("fr-FR")} F CFA
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white rounded-2xl border border-gray-200/80 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.04)] p-5 sm:p-6 space-y-5 h-fit">
                        <h3 className="text-base font-bold text-gray-900">Règlement</h3>

                        <div className="space-y-2">
                            <label className="text-xs font-semibold text-gray-600">Flux de facturation</label>
                            <div className="grid gap-2">
                                {[
                                    {
                                        id: "À la livraison",
                                        label: "Paiement à la sortie",
                                        sub: "Facturation après travaux",
                                    },
                                    {
                                        id: "Facture en attente",
                                        label: "Émettre une facture (En attente)",
                                        sub: "Génère une facture à encaisser plus tard",
                                    },
                                    {
                                        id: "Encaisser maintenant",
                                        label: "Paiement immédiat",
                                        sub: "Génère une facture acquittée dès maintenant",
                                    },
                                ].map((opt) => (
                                    <button
                                        key={opt.id}
                                        type="button"
                                        onClick={() => setFormData({ ...formData, paymentStatus: opt.id })}
                                        className={cn(
                                            "p-3.5 rounded-xl border text-left transition-all cursor-pointer",
                                            formData.paymentStatus === opt.id
                                                ? "border-primary bg-primary/5 ring-1 ring-primary"
                                                : "border-gray-200 bg-gray-50/50 hover:bg-white"
                                        )}
                                    >
                                        <div className="text-xs font-bold text-gray-900">{opt.label}</div>
                                        <div className="text-[11px] text-gray-500 mt-0.5">{opt.sub}</div>
                                    </button>
                                ))}
                            </div>
                        </div>

                        {formData.paymentStatus === "Encaisser maintenant" ? (
                            <div className="space-y-3 pt-1">
                                <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 flex items-center justify-between">
                                    <span className="text-xs font-semibold text-emerald-700">À encaisser</span>
                                    <span className="text-sm font-bold text-emerald-900 tabular-nums">
                                        {totalCost.toLocaleString("fr-FR")} F CFA
                                    </span>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-semibold text-gray-600">Mode de paiement</label>
                                    <PaymentMethodSelector
                                        value={formData.paymentMethod}
                                        onChange={(m) => setFormData({ ...formData, paymentMethod: m })}
                                        columns={2}
                                    />
                                </div>
                            </div>
                        ) : (
                            <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200/80 text-xs text-gray-600 leading-relaxed">
                                {formData.paymentStatus === "Facture en attente"
                                    ? "Une facture en attente de paiement sera créée et apparaîtra dans Factures & Encaissement."
                                    : "L'intervention sera ouverte en atelier. Vous pourrez la facturer et l'encaisser une fois terminée."}
                            </div>
                        )}

                        <div className="pt-2 space-y-2.5">
                            <Button
                                type="button"
                                disabled={isLoading}
                                onClick={handleSubmit}
                                className={cn(
                                    "w-full h-11 rounded-xl text-white font-semibold gap-2 cursor-pointer",
                                    formData.paymentStatus === "Encaisser maintenant"
                                        ? "bg-emerald-600 hover:bg-emerald-700"
                                        : "bg-primary hover:bg-primary/90"
                                )}
                            >
                                {isLoading ? (
                                    <Loader className="h-4 w-4 animate-spin" />
                                ) : formData.paymentStatus === "Encaisser maintenant" ? (
                                    <>
                                        <Banknote className="h-4 w-4" /> Confirmer & Encaisser
                                    </>
                                ) : formData.paymentStatus === "Facture en attente" ? (
                                    <>
                                        <FileText className="h-4 w-4" /> Confirmer & Facturer
                                    </>
                                ) : (
                                    <>
                                        <FileText className="h-4 w-4" /> Confirmer & Créer
                                    </>
                                )}
                            </Button>
                            <Button
                                type="button"
                                variant="ghost"
                                onClick={() => setStep(3)}
                                className="w-full h-10 rounded-xl text-xs font-semibold"
                            >
                                Modifier les prestations
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
