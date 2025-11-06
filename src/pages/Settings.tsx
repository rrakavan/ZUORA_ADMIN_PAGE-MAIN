import { User, Save } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/useAuth";
import { useBootstrapData, useContactData } from "@/hooks/useBootstrapData";
import { PageLoadingState, ErrorState } from "@/components/ui/DataStates";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { PageLayout } from "@/components/layout/PageLayout";
import { FormField, FormRow, ButtonGroup } from "@/components/forms/FormField";
import { COMPONENTS, SPACING } from "@/lib/design-system";
import { zuoraApiClient } from "../services/apiClient";

const accountSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  name: z.string().min(1, "Account name is required"),
  email: z.string().email("Please enter a valid email address"),
});

type AccountFormData = z.infer<typeof accountSchema>;

export default function Settings() {
  const { accountId } = useAuth();
  const { toast } = useToast();
  const [isSaving, setIsSaving] = useState(false);
  
  const {
    register,
    handleSubmit,
    formState: { errors, isDirty },
    reset,
    setValue
  } = useForm<AccountFormData>({
    resolver: zodResolver(accountSchema),
  });

  // Fetch bootstrap data using new hook
  const { 
    bootstrapData, 
    isLoading, 
    error, 
    refetchBootstrap 
  } = useBootstrapData();

  // Fetch contact details when bootstrap data is available
  const { 
    data: contactData, 
    isLoading: isLoadingContact 
  } = useContactData(bootstrapData?.account?.BillToId);

  // Update form when data loads
  useEffect(() => {
    if (bootstrapData?.account && contactData) {
      const account = bootstrapData.account;
      const contact = contactData;
      
      // Set form values
      setValue('firstName', contact.firstName || '');
      setValue('lastName', contact.lastName || '');
      setValue('name', account.Name || '');
      setValue('email', contact.workEmail || contact.personalEmail || '');
    }
  }, [bootstrapData, contactData, setValue]);

  const onSubmit = async (data: AccountFormData) => {
    if (!bootstrapData?.account) return;
    
    setIsSaving(true);
    
    try {
      const updateData = {
        name: data.name,
        billToContact: {
          firstName: data.firstName,
          lastName: data.lastName,
          workEmail: data.email,
        }
      };

      await zuoraApiClient.updateAccount(accountId!, updateData);
      
      toast({
        title: "Success",
        description: "Account information updated successfully.",
      });
      
      // Reset form dirty state
      reset(data);
      
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.response?.data?.reasons?.[0]?.message || "Failed to update account information.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading || isLoadingContact) {
    return (
      <PageLayout title="Account Settings" description="Manage your account preferences">
        <PageLoadingState layout="form" />
      </PageLayout>
    );
  }

  if (error) {
    return (
      <PageLayout title="Account Settings" description="Manage your account preferences">
        <ErrorState error={error} onRetry={refetchBootstrap} />
      </PageLayout>
    );
  }

  const account = bootstrapData?.account;
  const contact = contactData;

  return (
    <PageLayout title="Account Settings" description="Manage your account preferences">
      <Card className={COMPONENTS.card}>
        <CardHeader>
          <div className="flex items-center gap-3">
            <User className="h-5 w-5" />
            <div>
              <CardTitle>Profile Information</CardTitle>
              <CardDescription>Update your personal details</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className={SPACING.card}>
          <form onSubmit={handleSubmit(onSubmit)} className={SPACING.form}>
            <FormRow>
              <FormField label="First Name" error={errors.firstName?.message} required>
                <Input 
                  id="firstName" 
                  {...register('firstName')}
                  placeholder="Enter first name"
                />
              </FormField>
              <FormField label="Last Name" error={errors.lastName?.message} required>
                <Input 
                  id="lastName" 
                  {...register('lastName')}
                  placeholder="Enter last name"
                />
              </FormField>
            </FormRow>
            
            <FormField label="Account Name" error={errors.name?.message} required>
              <Input 
                id="name" 
                {...register('name')}
                placeholder="Enter account name"
              />
            </FormField>
            
            <FormField label="Email Address" error={errors.email?.message} required>
              <Input 
                id="email" 
                type="email" 
                {...register('email')}
                placeholder="Enter email address"
              />
            </FormField>
            
            <ButtonGroup>
              <Button 
                type="submit" 
                disabled={!isDirty || isSaving}
                className="flex items-center gap-2"
              >
                <Save className="h-4 w-4" />
                {isSaving ? 'Saving...' : 'Save Changes'}
              </Button>
            </ButtonGroup>
          </form>
        </CardContent>
      </Card>
    </PageLayout>
  );
}
