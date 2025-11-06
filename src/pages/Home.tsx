import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AdminConfigModal } from "@/components/AdminConfigModal";
import { StyleConfigModal } from "@/components/StyleConfigModal";
import { StyleToggle } from "@/components/StyleToggle";
import { GlobalHeader } from "@/components/GlobalHeader";
import { Settings, UserPlus, Shield, Palette } from "lucide-react";
import { useState } from "react";

export default function Home() {
  const navigate = useNavigate();
  const [showAdminConfig, setShowAdminConfig] = useState(false);
  const [showStyleConfig, setShowStyleConfig] = useState(false);

  return (
    <>
      <GlobalHeader />
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-primary/5 p-4 pt-24">
      <div className="relative w-full max-w-4xl">
        {/* Top-right buttons group */}
        <div className="absolute top-4 right-4 flex items-center gap-3">
          {/* Style Toggle */}
          <StyleToggle />
          
          {/* Style Config Button */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowStyleConfig(true)}
            className="h-8 px-2 text-xs"
            title="Configure Style"
          >
            <Palette className="h-3 w-3 mr-1" />
            Style
          </Button>
          
          {/* Settings Button */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowAdminConfig(true)}
            className="h-8 w-8 p-0"
            title="Configure Zuora API"
          >
            <Settings className="h-4 w-4" />
          </Button>
        </div>
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold tracking-tight mb-2">Zuora Portal</h1>
          <p className="text-muted-foreground text-lg">
            Choose your experience
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {/* New Subscriber Card */}
          <Card className="relative overflow-hidden hover:shadow-lg transition-shadow cursor-pointer border-2 hover:border-primary/50">
            <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-accent/10" />
            <CardHeader className="relative">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-3 rounded-lg bg-primary/10">
                  <UserPlus className="h-6 w-6 text-primary" />
                </div>
                <CardTitle className="text-2xl">New Subscriber</CardTitle>
              </div>
              <CardDescription className="text-base">
                Browse available plans and create a new subscription
              </CardDescription>
            </CardHeader>
            <CardContent className="relative">
              <Button
                onClick={() => navigate("/subscribe")}
                className="w-full"
                size="lg"
              >
                Get Started
                <Shield className="ml-2 h-4 w-4" />
              </Button>
            </CardContent>
          </Card>

          {/* Admin Portal Card */}
          <Card className="relative overflow-hidden hover:shadow-lg transition-shadow cursor-pointer border-2 hover:border-primary/50">
            <div className="absolute inset-0 bg-gradient-to-br from-accent/10 via-transparent to-primary/10" />
            <CardHeader className="relative">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-3 rounded-lg bg-accent/10">
                  <Shield className="h-6 w-6 text-accent" />
                </div>
                <CardTitle className="text-2xl">Admin Portal</CardTitle>
              </div>
              <CardDescription className="text-base">
                Manage your existing Zuora account and subscriptions
              </CardDescription>
            </CardHeader>
            <CardContent className="relative">
              <Button
                onClick={() => navigate("/login")}
                variant="outline"
                className="w-full"
                size="lg"
              >
                Go to Admin Page
                <Shield className="ml-2 h-4 w-4" />
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Admin Config Modal */}
        <AdminConfigModal
          isOpen={showAdminConfig}
          onClose={() => setShowAdminConfig(false)}
        />

        {/* Style Config Modal */}
        <StyleConfigModal
          isOpen={showStyleConfig}
          onClose={() => setShowStyleConfig(false)}
        />
      </div>
    </div>
    </>
  );
}


