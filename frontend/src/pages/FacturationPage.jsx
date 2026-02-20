import { useState, useEffect } from "react";
import { Layout } from "@/components/Layout";
import { apiClient } from "@/App";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { 
  Calculator,
  Euro,
  Clock, 
  Loader2,
  FileText,
  CalendarDays,
  Receipt
} from "lucide-react";
import { toast } from "sonner";
import { format, parse } from "date-fns";
import { fr } from "date-fns/locale";

export default function FacturationPage() {
  const [loading, setLoading] = useState(false);
  const [monthlyStats, setMonthlyStats] = useState(null);
  
  // Form state
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });
  const [tauxHoraire, setTauxHoraire] = useState("37.72");
  const [majorationSamedi, setMajorationSamedi] = useState("50");
  
  // Facture result
  const [facture, setFacture] = useState(null);

  useEffect(() => {
    fetchMonthlyStats();
  }, []);

  const fetchMonthlyStats = async () => {
    try {
      const response = await apiClient.get("/reports/monthly-stats");
      setMonthlyStats(response.data);
    } catch (error) {
      console.error("Error fetching monthly stats:", error);
    }
  };

  const calculateFacture = async () => {
    if (!selectedMonth || !tauxHoraire) {
      toast.error("Veuillez remplir tous les champs");
      return;
    }

    setLoading(true);
    try {
      const response = await apiClient.post("/facture/calculate", {
        month: selectedMonth,
        taux_horaire: parseFloat(tauxHoraire),
        majoration_samedi: parseFloat(majorationSamedi)
      });
      setFacture(response.data);
      toast.success("Facture calculée avec succès");
    } catch (error) {
      toast.error("Erreur lors du calcul de la facture");
    } finally {
      setLoading(false);
    }
  };

  const formatMonthName = (monthStr) => {
    try {
      const date = parse(monthStr, "yyyy-MM", new Date());
      return format(date, "MMMM yyyy", { locale: fr });
    } catch {
      return monthStr;
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR'
    }).format(amount);
  };

  // Get available months from stats
  const availableMonths = monthlyStats?.monthly_data?.map(m => m.month) || [];
  
  // Add current month if not in list
  const currentMonth = new Date().toISOString().slice(0, 7);
  if (!availableMonths.includes(currentMonth)) {
    availableMonths.unshift(currentMonth);
  }

  return (
    <Layout>
      <div className="space-y-6 animate-fade-in" data-testid="facturation-page">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Facturation</h1>
          <p className="text-slate-500 mt-1">Calcul automatique des factures mensuelles</p>
        </div>

        {/* Configuration Card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg font-semibold">
              <Calculator className="w-5 h-5 text-blue-600" />
              Configuration des tarifs
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="space-y-2">
                <Label htmlFor="month">Mois</Label>
                <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                  <SelectTrigger data-testid="month-select">
                    <SelectValue placeholder="Sélectionner un mois" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableMonths.map((month) => (
                      <SelectItem key={month} value={month}>
                        {formatMonthName(month)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="taux">Taux horaire (€)</Label>
                <div className="relative">
                  <Euro className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <Input
                    id="taux"
                    type="number"
                    step="0.01"
                    min="0"
                    value={tauxHoraire}
                    onChange={(e) => setTauxHoraire(e.target.value)}
                    className="pl-10 h-10"
                    data-testid="taux-horaire-input"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="majoration">Majoration Samedi (%)</Label>
                <div className="relative">
                  <Input
                    id="majoration"
                    type="number"
                    step="1"
                    min="0"
                    max="200"
                    value={majorationSamedi}
                    onChange={(e) => setMajorationSamedi(e.target.value)}
                    className="h-10"
                    data-testid="majoration-input"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">%</span>
                </div>
                <p className="text-xs text-slate-500">
                  Taux samedi: {formatCurrency(parseFloat(tauxHoraire || 0) * (1 + parseFloat(majorationSamedi || 0) / 100))}
                </p>
              </div>

              <div className="flex items-end">
                <Button 
                  onClick={calculateFacture}
                  disabled={loading}
                  className="w-full h-10 bg-blue-600 hover:bg-blue-700"
                  data-testid="calculate-button"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <Calculator className="w-4 h-4 mr-2" />
                      Calculer
                    </>
                  )}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Facture Result */}
        {facture && (
          <>
            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card className="border-l-4 border-l-blue-500">
                <CardContent className="pt-6">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                      <Clock className="w-6 h-6 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-sm text-slate-500">Heures normales</p>
                      <p className="text-2xl font-bold text-slate-900">{facture.heures_normales}h</p>
                      <p className="text-sm text-blue-600">{formatCurrency(facture.montant_heures_normales)}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-l-4 border-l-orange-500">
                <CardContent className="pt-6">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                      <CalendarDays className="w-6 h-6 text-orange-600" />
                    </div>
                    <div>
                      <p className="text-sm text-slate-500">Heures Samedi (+{majorationSamedi}%)</p>
                      <p className="text-2xl font-bold text-orange-600">{facture.heures_samedi}h</p>
                      <p className="text-sm text-orange-600">{formatCurrency(facture.montant_heures_samedi)}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-l-4 border-l-emerald-500">
                <CardContent className="pt-6">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-emerald-100 rounded-lg flex items-center justify-center">
                      <Receipt className="w-6 h-6 text-emerald-600" />
                    </div>
                    <div>
                      <p className="text-sm text-slate-500">Total HT</p>
                      <p className="text-2xl font-bold text-emerald-600">{formatCurrency(facture.total_ht)}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-l-4 border-l-purple-500 bg-purple-50">
                <CardContent className="pt-6">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-purple-200 rounded-lg flex items-center justify-center">
                      <Euro className="w-6 h-6 text-purple-700" />
                    </div>
                    <div>
                      <p className="text-sm text-purple-600">Total TTC</p>
                      <p className="text-3xl font-bold text-purple-700">{formatCurrency(facture.total_ttc)}</p>
                      <p className="text-xs text-purple-500">TVA 20%: {formatCurrency(facture.tva)}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Facture Details */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg font-semibold">
                  <FileText className="w-5 h-5 text-slate-500" />
                  Facture - {formatMonthName(facture.month)}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="bg-slate-50 rounded-lg p-6 mb-6">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <p className="text-slate-500">Taux horaire normal</p>
                      <p className="font-semibold">{formatCurrency(facture.taux_horaire)}</p>
                    </div>
                    <div>
                      <p className="text-slate-500">Taux horaire samedi</p>
                      <p className="font-semibold text-orange-600">{formatCurrency(facture.taux_horaire_samedi)}</p>
                    </div>
                    <div>
                      <p className="text-slate-500">Total heures</p>
                      <p className="font-semibold">{(facture.heures_normales + facture.heures_samedi).toFixed(2)}h</p>
                    </div>
                    <div>
                      <p className="text-slate-500">Période</p>
                      <p className="font-semibold capitalize">{formatMonthName(facture.month)}</p>
                    </div>
                  </div>
                </div>

                {/* Details by Agent */}
                <h3 className="font-semibold text-slate-700 mb-4">Détail par agent</h3>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-slate-50">
                        <TableHead className="uppercase text-xs tracking-wider">Agent</TableHead>
                        <TableHead className="uppercase text-xs tracking-wider text-center">Heures normales</TableHead>
                        <TableHead className="uppercase text-xs tracking-wider text-center">Heures samedi</TableHead>
                        <TableHead className="uppercase text-xs tracking-wider text-right">Montant</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {facture.details_par_agent.map((agent) => (
                        <TableRow key={agent.user_id}>
                          <TableCell className="font-medium">
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 bg-slate-200 rounded-full flex items-center justify-center">
                                <span className="text-xs font-medium text-slate-600">
                                  {agent.user_prenom?.[0]}{agent.user_nom?.[0]}
                                </span>
                              </div>
                              {agent.user_prenom} {agent.user_nom}
                            </div>
                          </TableCell>
                          <TableCell className="text-center">{agent.heures_normales.toFixed(2)}h</TableCell>
                          <TableCell className="text-center text-orange-600">{agent.heures_samedi.toFixed(2)}h</TableCell>
                          <TableCell className="text-right font-semibold text-blue-600">
                            {formatCurrency(agent.montant)}
                          </TableCell>
                        </TableRow>
                      ))}
                      {/* Total Row */}
                      <TableRow className="bg-slate-100 font-semibold">
                        <TableCell>TOTAL</TableCell>
                        <TableCell className="text-center">{facture.heures_normales}h</TableCell>
                        <TableCell className="text-center text-orange-600">{facture.heures_samedi}h</TableCell>
                        <TableCell className="text-right text-blue-600">
                          {formatCurrency(facture.total_ht)}
                        </TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </div>

                {/* Totals */}
                <div className="mt-6 border-t pt-6">
                  <div className="flex flex-col items-end space-y-2">
                    <div className="flex justify-between w-64">
                      <span className="text-slate-600">Total HT</span>
                      <span className="font-semibold">{formatCurrency(facture.total_ht)}</span>
                    </div>
                    <div className="flex justify-between w-64">
                      <span className="text-slate-600">TVA (20%)</span>
                      <span className="font-semibold">{formatCurrency(facture.tva)}</span>
                    </div>
                    <div className="flex justify-between w-64 text-lg border-t pt-2">
                      <span className="font-bold text-purple-700">Total TTC</span>
                      <span className="font-bold text-purple-700">{formatCurrency(facture.total_ttc)}</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </>
        )}

        {/* Empty State */}
        {!facture && (
          <Card>
            <CardContent className="py-12">
              <div className="text-center text-slate-500">
                <Calculator className="w-16 h-16 mx-auto mb-4 text-slate-300" />
                <p className="text-lg font-medium">Calculez votre facture</p>
                <p className="text-sm mt-1">Sélectionnez un mois et configurez vos tarifs pour générer une facture</p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </Layout>
  );
}
