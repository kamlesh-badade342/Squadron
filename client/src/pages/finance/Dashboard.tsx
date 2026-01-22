import { Sidebar } from "@/components/layout/Sidebar";
import { StatCard } from "@/components/ui/stat-card";
import { useDashboardStats, useActiveCampaign } from "@/hooks/use-assets";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  Monitor, 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  ArrowRight,
  Calendar
} from "lucide-react";
import { motion } from "framer-motion";
import { format } from "date-fns";
import { Progress } from "@/components/ui/progress";

export default function FinanceDashboard() {
  const { data: stats } = useDashboardStats();
  const { data: activeCampaign } = useActiveCampaign();

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  };

  return (
    <div className="flex min-h-screen bg-gray-50/50">
      <Sidebar />
      <main className="flex-1 p-8 overflow-y-auto">
        <motion.div 
          variants={container}
          initial="hidden"
          animate="show"
          className="max-w-7xl mx-auto space-y-8"
        >
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-gray-900">Financial Overview</h1>
              <p className="text-muted-foreground mt-1">Track asset value, verification progress, and compliance.</p>
            </div>
            <Button size="lg" className="gap-2 shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/30">
              <Calendar className="w-4 h-4" />
              New Audit Campaign
            </Button>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            <motion.div variants={item}>
              <StatCard
                title="Total Assets"
                value={stats?.totalAssets || 0}
                icon={Monitor}
                variant="primary"
              />
            </motion.div>
            <motion.div variants={item}>
              <StatCard
                title="Verified"
                value={stats?.verificationCompleted || 0}
                icon={CheckCircle2}
                trend="12%"
                trendUp={true}
              />
            </motion.div>
            <motion.div variants={item}>
              <StatCard
                title="Pending"
                value={stats?.pendingVerifications || 0}
                icon={Clock}
                variant="warning"
              />
            </motion.div>
            <motion.div variants={item}>
              <StatCard
                title="Exceptions"
                value={stats?.exceptions || 0}
                icon={AlertTriangle}
                variant="destructive"
              />
            </motion.div>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            <motion.div variants={item} className="md:col-span-2">
              <Card className="h-full border-none shadow-lg shadow-black/5">
                <CardHeader>
                  <CardTitle>Active Campaign</CardTitle>
                </CardHeader>
                <CardContent>
                  {activeCampaign ? (
                    <div className="space-y-6">
                      <div className="flex items-center justify-between bg-primary/5 p-4 rounded-xl border border-primary/10">
                        <div>
                          <h3 className="font-semibold text-lg text-primary">{activeCampaign.name}</h3>
                          <p className="text-sm text-muted-foreground">
                            {format(new Date(activeCampaign.startDate), "MMM d, yyyy")} - {format(new Date(activeCampaign.endDate), "MMM d, yyyy")}
                          </p>
                        </div>
                        <div className="text-right">
                          <span className="inline-flex items-center rounded-full bg-green-50 px-2.5 py-0.5 text-xs font-medium text-green-700 ring-1 ring-inset ring-green-600/20">
                            Active
                          </span>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="font-medium">Overall Progress</span>
                          <span className="text-muted-foreground">
                            {Math.round(((activeCampaign.verifiedCount || 0) / (activeCampaign.totalEmployees || 1)) * 100)}%
                          </span>
                        </div>
                        <Progress value={((activeCampaign.verifiedCount || 0) / (activeCampaign.totalEmployees || 1)) * 100} className="h-2" />
                      </div>

                      <div className="grid grid-cols-3 gap-4 pt-4">
                        <div className="p-4 rounded-xl bg-gray-50 border border-gray-100">
                          <div className="text-2xl font-bold text-gray-900">{activeCampaign.totalEmployees}</div>
                          <div className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Total Staff</div>
                        </div>
                        <div className="p-4 rounded-xl bg-gray-50 border border-gray-100">
                          <div className="text-2xl font-bold text-gray-900">{activeCampaign.verifiedCount}</div>
                          <div className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Responses</div>
                        </div>
                        <div className="p-4 rounded-xl bg-gray-50 border border-gray-100">
                          <div className="text-2xl font-bold text-gray-900">
                            {(activeCampaign.totalEmployees || 0) - (activeCampaign.verifiedCount || 0)}
                          </div>
                          <div className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Remaining</div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center h-48 text-muted-foreground">
                      <p>No active campaign</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>

            <motion.div variants={item}>
              <Card className="h-full border-none shadow-lg shadow-black/5 bg-gradient-to-b from-primary to-primary/90 text-primary-foreground">
                <CardHeader>
                  <CardTitle className="text-white">Quick Actions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Button variant="secondary" className="w-full justify-between" size="lg">
                    Generate Report
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                  <Button variant="secondary" className="w-full justify-between bg-white/10 hover:bg-white/20 text-white border-0" size="lg">
                    Review Exceptions
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                  <Button variant="secondary" className="w-full justify-between bg-white/10 hover:bg-white/20 text-white border-0" size="lg">
                    Export Data
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
