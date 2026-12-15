"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { cleanupAutoVacancyForRentPayment, syncAutomaticVacancies } from "@/lib/data";
import { formatPeriod } from "@/lib/format";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { FormState, SpaceStatus } from "@/lib/types";
import {
  isValidSpaceStatus,
  sanitizeStorageFileName,
  validateAdminPaymentInput,
  validateExpenseInput,
  validateLeaseInput,
  validateModuleFinancingInput,
  validateSpaceUpdateInput,
  validateVacancyInput,
} from "@/lib/validation";

export async function createAdminPaymentAction(_prevState: FormState, formData: FormData): Promise<FormState> {
  const user = await requireAdmin();
  const leaseId = String(formData.get("lease_id") ?? "").trim();
  const paymentTypeRaw = String(formData.get("payment_type") ?? "rent").trim();
  const periodMonth = Number(formData.get("period_month"));
  const periodYear = Number(formData.get("period_year"));
  const amount = Number(formData.get("amount"));
  const adminNote = String(formData.get("admin_note") ?? "").trim();
  const receiptFile = formData.get("receipt") as File | null;

  const validationError = validateAdminPaymentInput({
    leaseId,
    paymentType: paymentTypeRaw,
    periodMonth,
    periodYear,
    amount,
    hasFile: Boolean(receiptFile && receiptFile.size > 0),
  });
  if (validationError) return validationError;

  const validReceiptFile = receiptFile!;
  const supabase = user.supabase;

  const { data: lease } = await supabase
    .from("leases")
    .select("id, space_id, tenant_id, active")
    .eq("id", leaseId)
    .eq("active", true)
    .maybeSingle();

  if (!lease) {
    return {
      ok: false,
      message: "El contrato seleccionado no está activo o no fue encontrado.",
    };
  }

  const { data: existingPayment } = await supabase
    .from("payments")
    .select("id, status")
    .eq("lease_id", lease.id)
    .eq("payment_type", paymentTypeRaw)
    .eq("period_year", periodYear)
    .eq("period_month", periodMonth)
    .neq("status", "rejected")
    .maybeSingle();

  if (existingPayment) {
    const estado = existingPayment.status === "verified" ? "ya fue verificado" : "está pendiente de revisión";
    const tipoLabel = paymentTypeRaw === "electricity" ? "recibo de energía eléctrica" : "pago de renta";
    return {
      ok: false,
      message: `Ya existe un ${tipoLabel} registrado para este local en el período seleccionado que ${estado}.`,
    };
  }

  const { ext: safeExt } = sanitizeStorageFileName(validReceiptFile.name, [
    "jpg",
    "jpeg",
    "png",
    "webp",
    "pdf",
    "heic",
    "heif",
  ]);
  const filePath = `${lease.tenant_id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${safeExt}`;

  const arrayBuffer = await validReceiptFile.arrayBuffer();
  const fileBuffer = Buffer.from(arrayBuffer);
  const contentType = validReceiptFile.type || (safeExt === "pdf" ? "application/pdf" : "image/jpeg");

  const adminClient = createSupabaseAdminClient();
  const { error: uploadError } = await supabase.storage.from("receipts").upload(filePath, fileBuffer, {
    contentType,
    upsert: false,
  });

  if (uploadError) {
    const { error: adminUploadError } = await adminClient.storage.from("receipts").upload(filePath, fileBuffer, {
      contentType,
      upsert: false,
    });
    if (adminUploadError) {
      return {
        ok: false,
        message: "No se pudo subir el archivo del comprobante. Intente de nuevo.",
      };
    }
  }

  const { error: insertError } = await supabase.from("payments").insert({
    lease_id: lease.id,
    payment_type: paymentTypeRaw,
    amount,
    period_month: periodMonth,
    period_year: periodYear,
    receipt_path: filePath,
    status: "verified",
    reviewed_at: new Date().toISOString(),
    admin_note: adminNote || null,
  });

  if (insertError) {
    await adminClient.storage.from("receipts").remove([filePath]);
    return {
      ok: false,
      message: "Error al guardar el pago en el sistema. Intente de nuevo.",
    };
  }

  if (paymentTypeRaw === "rent") {
    await cleanupAutoVacancyForRentPayment({
      spaceId: lease.space_id,
      periodYear,
      periodMonth,
      client: supabase,
    });
  }

  revalidatePath("/admin");
  revalidatePath("/admin/pagos");
  revalidatePath("/admin/historial");
  revalidatePath("/admin/rentabilidad");
  revalidatePath("/portal");

  return {
    ok: true,
    message:
      paymentTypeRaw === "electricity"
        ? "Recibo de energía eléctrica registrado y verificado exitosamente."
        : "Pago registrado y verificado exitosamente.",
  };
}

export async function verifyPaymentAction(formData: FormData): Promise<void> {
  const user = await requireAdmin();
  const paymentId = String(formData.get("payment_id") ?? "");

  if (!paymentId) return;

  const supabase = user.supabase;
  const { data: payment } = await supabase
    .from("payments")
    .select("payment_type, period_year, period_month, lease:leases(space_id)")
    .eq("id", paymentId)
    .maybeSingle();

  const { error } = await supabase
    .from("payments")
    .update({
      status: "verified",
      reviewed_at: new Date().toISOString(),
      admin_note: null,
    })
    .eq("id", paymentId);

  if (!error && payment && (payment.payment_type ?? "rent") === "rent") {
    const leaseRel = payment.lease as { space_id?: string } | { space_id?: string }[] | null;
    const spaceId = Array.isArray(leaseRel) ? leaseRel[0]?.space_id : leaseRel?.space_id;
    if (spaceId) {
      await cleanupAutoVacancyForRentPayment({
        spaceId,
        periodYear: payment.period_year,
        periodMonth: payment.period_month,
        client: supabase,
      });
    }
  }

  revalidatePath("/admin");
  revalidatePath("/admin/pagos");
  revalidatePath("/admin/historial");
  revalidatePath("/admin/rentabilidad");
  revalidatePath("/portal");
}

export async function rejectPaymentAction(formData: FormData): Promise<void> {
  const user = await requireAdmin();
  const paymentId = String(formData.get("payment_id") ?? "");
  const adminNote = String(formData.get("admin_note") ?? "").trim();

  if (!paymentId) return;

  const supabase = user.supabase;
  await supabase
    .from("payments")
    .update({
      status: "rejected",
      reviewed_at: new Date().toISOString(),
      admin_note: adminNote || "Comprobante rechazado por la administración.",
    })
    .eq("id", paymentId);

  revalidatePath("/admin");
  revalidatePath("/admin/pagos");
  revalidatePath("/admin/historial");
  revalidatePath("/portal");
}

export async function updateSpaceStatusAction(_prevState: FormState, formData: FormData): Promise<FormState> {
  const user = await requireAdmin();
  const spaceId = String(formData.get("space_id") ?? "");
  const status = String(formData.get("status") ?? "") as SpaceStatus;
  const price = Number(formData.get("price"));

  if (!spaceId || !isValidSpaceStatus(status)) {
    return { ok: false, message: "Datos del local inválidos." };
  }

  const supabase = user.supabase;
  const { error } = await supabase
    .from("spaces")
    .update({ status, price: price > 0 ? price : undefined })
    .eq("id", spaceId);

  if (error) {
    return { ok: false, message: "No se pudo actualizar el estado del local." };
  }

  revalidatePath("/admin");
  revalidatePath("/");
  return { ok: true, message: "Estado del local actualizado correctamente." };
}

function parseJsonStringArray(raw: FormDataEntryValue | null): string[] {
  if (typeof raw !== "string") return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
  } catch {
    return [];
  }
}

async function uploadSpaceImages(
  supabase: Awaited<ReturnType<typeof requireAdmin>>["supabase"],
  files: File[],
  folderPrefix: string
): Promise<{ urls: string[]; uploadedPaths: string[]; error: string | null }> {
  const urls: string[] = [];
  const uploadedPaths: string[] = [];
  const adminClient = createSupabaseAdminClient();

  for (const file of files) {
    if (!file || file.size <= 0 || typeof file.arrayBuffer !== "function") continue;
    const { ext: safeExt } = sanitizeStorageFileName(file.name, ["jpg", "jpeg", "png", "webp"]);
    const filePath = `${folderPrefix}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${safeExt}`;
    const arrayBuffer = await file.arrayBuffer();
    const fileBuffer = Buffer.from(arrayBuffer);
    const contentType = file.type || "image/jpeg";

    let { error: uploadError } = await supabase.storage.from("spaces").upload(filePath, fileBuffer, {
      contentType,
      upsert: false,
    });

    if (uploadError) {
      const fallback = await adminClient.storage.from("spaces").upload(filePath, fileBuffer, {
        contentType,
        upsert: false,
      });
      uploadError = fallback.error;
    }

    if (uploadError) {
      if (uploadedPaths.length > 0) {
        await adminClient.storage.from("spaces").remove(uploadedPaths);
      }
      return {
        urls: [],
        uploadedPaths: [],
        error: "No se pudo subir una de las fotografías del local. Intente de nuevo.",
      };
    }

    uploadedPaths.push(filePath);
    const { data: publicUrlData } = supabase.storage.from("spaces").getPublicUrl(filePath);
    if (publicUrlData?.publicUrl) {
      urls.push(publicUrlData.publicUrl);
    }
  }

  return { urls, uploadedPaths, error: null };
}

export async function updateSpaceAction(_prevState: FormState, formData: FormData): Promise<FormState> {
  const user = await requireAdmin();
  const spaceId = String(formData.get("space_id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const status = String(formData.get("status") ?? "") as SpaceStatus;
  const price = Number(formData.get("price"));
  const sortOrder = Number(formData.get("sort_order") ?? 0);
  const businessName = String(formData.get("business_name") ?? "").trim();
  const businessDescription = String(formData.get("business_description") ?? "").trim();

  const newImages = (formData.getAll("new_images") as File[]).filter(
    (file) => file && file.size > 0 && typeof file.arrayBuffer === "function"
  );
  const newBusinessImages = (formData.getAll("new_business_images") as File[]).filter(
    (file) => file && file.size > 0 && typeof file.arrayBuffer === "function"
  );

  const validationError = validateSpaceUpdateInput({
    spaceId,
    name,
    status,
    price,
    businessName,
    businessDescription,
    businessImageByteSizes: newBusinessImages.map((file) => file.size),
  });
  if (validationError) return validationError;

  const existingImageUrls = parseJsonStringArray(formData.get("existing_images"));
  const existingBusinessImageUrls = parseJsonStringArray(formData.get("existing_business_images"));

  const supabase = user.supabase;
  const spaceUpload = await uploadSpaceImages(supabase, newImages, spaceId);
  if (spaceUpload.error) {
    return { ok: false, message: spaceUpload.error };
  }

  const businessUpload = await uploadSpaceImages(supabase, newBusinessImages, `${spaceId}/business`);
  if (businessUpload.error) {
    if (spaceUpload.uploadedPaths.length > 0) {
      const adminClient = createSupabaseAdminClient();
      await adminClient.storage.from("spaces").remove(spaceUpload.uploadedPaths);
    }
    return { ok: false, message: businessUpload.error };
  }

  const allUploadedPaths = [...spaceUpload.uploadedPaths, ...businessUpload.uploadedPaths];
  const finalImageUrls = [...existingImageUrls, ...spaceUpload.urls];
  const finalBusinessImageUrls = [...existingBusinessImageUrls, ...businessUpload.urls];

  const { error } = await supabase
    .from("spaces")
    .update({
      name,
      description,
      price,
      status,
      sort_order: isNaN(sortOrder) ? 0 : sortOrder,
      image_urls: finalImageUrls,
      business_name: businessName || null,
      business_description: businessDescription || null,
      business_image_urls: finalBusinessImageUrls,
    })
    .eq("id", spaceId);

  if (error) {
    if (allUploadedPaths.length > 0) {
      const adminClient = createSupabaseAdminClient();
      await adminClient.storage.from("spaces").remove(allUploadedPaths);
    }
    return { ok: false, message: "Error al actualizar los datos del local." };
  }

  revalidatePath("/admin");
  revalidatePath("/");
  return { ok: true, message: "Local actualizado exitosamente." };
}

export async function createLeaseAction(_prevState: FormState, formData: FormData): Promise<FormState> {
  const user = await requireAdmin();
  const spaceId = String(formData.get("space_id") ?? "");
  const tenantId = String(formData.get("tenant_id") ?? "");
  const startDate = String(formData.get("start_date") ?? "").trim();
  const endDate = String(formData.get("end_date") ?? "").trim();
  const monthlyRent = Number(formData.get("monthly_rent"));

  const leaseValidationError = validateLeaseInput({ spaceId, tenantId, startDate, endDate, monthlyRent });
  if (leaseValidationError) return leaseValidationError;

  const supabase = user.supabase;

  const { data: existingActive } = await supabase
    .from("leases")
    .select("id")
    .eq("space_id", spaceId)
    .eq("active", true)
    .maybeSingle();

  if (existingActive) {
    return {
      ok: false,
      message: "Este local ya tiene un contrato activo vigente. Finalice el contrato previo antes de crear uno nuevo.",
    };
  }

  const leaseId = crypto.randomUUID();
  const contractFiles = formData.getAll("contract_files") as File[];
  const uploadedPaths: string[] = [];
  const adminClient = createSupabaseAdminClient();

  for (const file of contractFiles) {
    if (file && file.size > 0 && typeof file.arrayBuffer === "function") {
      const fileExt = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const safeExt = ["jpg", "jpeg", "png", "webp", "pdf", "heic", "heif"].includes(fileExt)
        ? fileExt
        : "jpg";
      const cleanBaseName =
        file.name
          .replace(/\.[^/.]+$/, "")
          .replace(/[^a-zA-Z0-9_-]/g, "_")
          .slice(0, 40) || "doc";
      const filePath = `${leaseId}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${cleanBaseName}.${safeExt}`;
      const arrayBuffer = await file.arrayBuffer();
      const fileBuffer = Buffer.from(arrayBuffer);

      const contentType = file.type || (safeExt === "pdf" ? "application/pdf" : "image/jpeg");

      const { error: uploadError } = await supabase.storage
        .from("contracts")
        .upload(filePath, fileBuffer, {
          contentType,
          upsert: false,
        });

      if (uploadError) {
        const { error: adminUploadError } = await adminClient.storage
          .from("contracts")
          .upload(filePath, fileBuffer, {
            contentType,
            upsert: false,
          });
        if (!adminUploadError) {
          uploadedPaths.push(filePath);
        }
      } else {
        uploadedPaths.push(filePath);
      }
    }
  }

  const { error: leaseError } = await supabase.from("leases").insert({
    id: leaseId,
    space_id: spaceId,
    tenant_id: tenantId,
    start_date: startDate,
    end_date: endDate,
    monthly_rent: monthlyRent,
    active: true,
    contract_files: uploadedPaths,
  });

  if (leaseError) {
    if (uploadedPaths.length > 0) {
      await adminClient.storage.from("contracts").remove(uploadedPaths);
    }
    return { ok: false, message: "Error al registrar el contrato de arrendamiento." };
  }

  await supabase.from("spaces").update({ status: "occupied" }).eq("id", spaceId);

  revalidatePath("/admin");
  revalidatePath("/admin/contratos");
  revalidatePath("/");
  revalidatePath("/portal");

  return { ok: true, message: "Contrato creado exitosamente y disponibilidad del local actualizada a ocupado." };
}

export async function updateLeaseAction(_prevState: FormState, formData: FormData): Promise<FormState> {
  const user = await requireAdmin();
  const leaseId = String(formData.get("lease_id") ?? "");
  const spaceId = String(formData.get("space_id") ?? "");
  const tenantId = String(formData.get("tenant_id") ?? "");
  const startDate = String(formData.get("start_date") ?? "").trim();
  const endDate = String(formData.get("end_date") ?? "").trim();
  const monthlyRent = Number(formData.get("monthly_rent"));
  const active = formData.get("active") === "true" || formData.get("active") === "on";

  if (!leaseId || !spaceId || !tenantId || !startDate || !endDate) {
    return { ok: false, message: "Todos los campos del contrato son obligatorios." };
  }

  if (isNaN(monthlyRent) || monthlyRent <= 0) {
    return { ok: false, message: "La renta mensual debe ser un monto mayor a 0." };
  }

  if (endDate <= startDate) {
    return { ok: false, message: "La fecha de finalización debe ser posterior a la fecha de inicio." };
  }

  const supabase = user.supabase;

  const { data: currentLease } = await supabase
    .from("leases")
    .select("space_id, active")
    .eq("id", leaseId)
    .single();

  if (!currentLease) {
    return { ok: false, message: "El contrato no existe." };
  }

  if (active) {
    const { data: otherActive } = await supabase
      .from("leases")
      .select("id")
      .eq("space_id", spaceId)
      .eq("active", true)
      .neq("id", leaseId)
      .maybeSingle();

    if (otherActive) {
      return { ok: false, message: "El local seleccionado ya tiene otro contrato activo." };
    }
  }

  const existingFilesRaw = String(formData.get("existing_contract_files") ?? "[]");
  let finalContractFiles: string[] = [];
  try {
    finalContractFiles = JSON.parse(existingFilesRaw);
  } catch {
    finalContractFiles = [];
  }

  const newContractFiles = formData.getAll("new_contract_files") as File[];
  const adminClient = createSupabaseAdminClient();

  for (const file of newContractFiles) {
    if (file && file.size > 0 && typeof file.arrayBuffer === "function") {
      const fileExt = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const safeExt = ["jpg", "jpeg", "png", "webp", "pdf", "heic", "heif"].includes(fileExt)
        ? fileExt
        : "jpg";
      const cleanBaseName =
        file.name
          .replace(/\.[^/.]+$/, "")
          .replace(/[^a-zA-Z0-9_-]/g, "_")
          .slice(0, 40) || "doc";
      const filePath = `${leaseId}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${cleanBaseName}.${safeExt}`;
      const arrayBuffer = await file.arrayBuffer();
      const fileBuffer = Buffer.from(arrayBuffer);

      const contentType = file.type || (safeExt === "pdf" ? "application/pdf" : "image/jpeg");

      const { error: uploadError } = await supabase.storage
        .from("contracts")
        .upload(filePath, fileBuffer, {
          contentType,
          upsert: false,
        });

      if (uploadError) {
        const { error: adminUploadError } = await adminClient.storage
          .from("contracts")
          .upload(filePath, fileBuffer, {
            contentType,
            upsert: false,
          });
        if (!adminUploadError) {
          finalContractFiles.push(filePath);
        }
      } else {
        finalContractFiles.push(filePath);
      }
    }
  }

  const { error: updateError } = await supabase
    .from("leases")
    .update({
      space_id: spaceId,
      tenant_id: tenantId,
      start_date: startDate,
      end_date: endDate,
      monthly_rent: monthlyRent,
      active,
      contract_files: finalContractFiles,
    })
    .eq("id", leaseId);

  if (updateError) {
    return { ok: false, message: "Error al actualizar el contrato." };
  }

  if (!active && currentLease.active) {
    await supabase.from("spaces").update({ status: "available" }).eq("id", currentLease.space_id);
  } else if (active && !currentLease.active) {
    await supabase.from("spaces").update({ status: "occupied" }).eq("id", spaceId);
  } else if (active && currentLease.space_id !== spaceId) {
    await supabase.from("spaces").update({ status: "available" }).eq("id", currentLease.space_id);
    await supabase.from("spaces").update({ status: "occupied" }).eq("id", spaceId);
  }

  revalidatePath("/admin");
  revalidatePath("/admin/contratos");
  revalidatePath("/");
  revalidatePath("/portal");

  return { ok: true, message: "Contrato actualizado exitosamente." };
}

export async function terminateLeaseAction(_prevState: FormState, formData: FormData): Promise<FormState> {
  const user = await requireAdmin();
  const leaseId = String(formData.get("lease_id") ?? "");

  if (!leaseId) {
    return { ok: false, message: "Identificador de contrato no proporcionado." };
  }

  const supabase = user.supabase;
  const { data: lease } = await supabase
    .from("leases")
    .select("space_id, active")
    .eq("id", leaseId)
    .single();

  if (!lease) {
    return { ok: false, message: "El contrato no fue encontrado." };
  }

  const { error } = await supabase
    .from("leases")
    .update({ active: false })
    .eq("id", leaseId);

  if (error) {
    return { ok: false, message: "Error al finalizar el contrato." };
  }

  await supabase.from("spaces").update({ status: "available" }).eq("id", lease.space_id);

  revalidatePath("/admin");
  revalidatePath("/admin/contratos");
  revalidatePath("/");
  revalidatePath("/portal");

  return { ok: true, message: "Contrato finalizado exitosamente y disponibilidad del local actualizada a disponible." };
}

export async function createTenantAction(_prevState: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const name = String(formData.get("name") ?? "").trim();
  const contactInfo = String(formData.get("contact_info") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "").trim() || "PlazaAragon2026!";

  if (!name || !email) {
    return { ok: false, message: "El nombre y el correo electrónico del inquilino son obligatorios." };
  }

  const adminClient = createSupabaseAdminClient();
  const { data: created, error: authError } = await adminClient.auth.admin.createUser({
    email,
    password,
    app_metadata: { role: "tenant" },
    user_metadata: { name },
    email_confirm: true,
  });

  if (authError || !created?.user) {
    return { ok: false, message: authError?.message || "No se pudo crear la cuenta del inquilino." };
  }

  const { error: tenantError } = await adminClient.from("tenants").insert({
    id: created.user.id,
    name,
    contact_info: contactInfo,
  });

  if (tenantError) {
    return { ok: false, message: "Usuario creado, pero hubo un error al guardar los datos del inquilino." };
  }

  revalidatePath("/admin/contratos");
  return { ok: true, message: "Inquilino registrado exitosamente." };
}

function revalidateLeaseViews() {
  revalidatePath("/admin");
  revalidatePath("/admin/contratos");
  revalidatePath("/admin/pagos");
  revalidatePath("/admin/historial");
  revalidatePath("/");
  revalidatePath("/portal");
}

export async function updateTenantAction(_prevState: FormState, formData: FormData): Promise<FormState> {
  const user = await requireAdmin();
  const tenantId = String(formData.get("tenant_id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const contactInfo = String(formData.get("contact_info") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "").trim();

  if (!tenantId || !name || !email) {
    return { ok: false, message: "El nombre y el correo electrónico del inquilino son obligatorios." };
  }

  const adminClient = createSupabaseAdminClient();
  const { data: authData, error: getUserError } = await adminClient.auth.admin.getUserById(tenantId);
  const authUser = authData?.user;

  if (getUserError || !authUser) {
    return { ok: false, message: "No se encontró la cuenta de acceso del inquilino." };
  }

  if (authUser.app_metadata?.role === "admin") {
    return { ok: false, message: "No se puede modificar una cuenta de administrador desde aquí." };
  }

  const emailChanged = (authUser.email ?? "").toLowerCase() !== email;
  if (emailChanged || password || authUser.user_metadata?.name !== name) {
    const { error: authError } = await adminClient.auth.admin.updateUserById(tenantId, {
      ...(emailChanged ? { email, email_confirm: true } : {}),
      ...(password ? { password } : {}),
      user_metadata: { ...authUser.user_metadata, name },
    });

    if (authError) {
      return { ok: false, message: authError.message || "No se pudo actualizar la cuenta del inquilino." };
    }
  }

  const { error: tenantError } = await user.supabase
    .from("tenants")
    .update({ name, contact_info: contactInfo })
    .eq("id", tenantId);

  if (tenantError) {
    return { ok: false, message: "Error al actualizar los datos del inquilino." };
  }

  revalidateLeaseViews();
  return { ok: true, message: "Inquilino actualizado exitosamente." };
}

export async function deleteTenantAction(_prevState: FormState, formData: FormData): Promise<FormState> {
  const user = await requireAdmin();
  const tenantId = String(formData.get("tenant_id") ?? "");

  if (!tenantId) {
    return { ok: false, message: "Identificador de inquilino no proporcionado." };
  }

  const supabase = user.supabase;
  const { count, error: countError } = await supabase
    .from("leases")
    .select("id", { count: "exact", head: true })
    .eq("tenant_id", tenantId);

  if (countError) {
    return { ok: false, message: "No se pudo verificar los contratos del inquilino." };
  }

  if ((count ?? 0) > 0) {
    return {
      ok: false,
      message: `Este inquilino tiene ${count} contrato(s) registrado(s). Elimine sus contratos antes de eliminar al inquilino.`,
    };
  }

  const adminClient = createSupabaseAdminClient();
  const { data: authData } = await adminClient.auth.admin.getUserById(tenantId);
  const authUser = authData?.user;

  if (authUser?.app_metadata?.role === "admin") {
    return { ok: false, message: "No se puede eliminar una cuenta de administrador." };
  }

  if (authUser) {
    // Deleting the auth user cascades to public.tenants (FK on delete cascade).
    const { error: deleteUserError } = await adminClient.auth.admin.deleteUser(tenantId);
    if (deleteUserError) {
      return { ok: false, message: "No se pudo eliminar la cuenta de acceso del inquilino." };
    }
  }

  // Covers orphan tenant rows without an auth user; no-op if the cascade already removed it.
  const { error: tenantError } = await supabase.from("tenants").delete().eq("id", tenantId);
  if (tenantError) {
    return { ok: false, message: "Error al eliminar los datos del inquilino." };
  }

  revalidateLeaseViews();
  return { ok: true, message: "Inquilino eliminado exitosamente." };
}

export async function deleteLeaseAction(_prevState: FormState, formData: FormData): Promise<FormState> {
  const user = await requireAdmin();
  const leaseId = String(formData.get("lease_id") ?? "");

  if (!leaseId) {
    return { ok: false, message: "Identificador de contrato no proporcionado." };
  }

  const supabase = user.supabase;
  const { data: lease } = await supabase
    .from("leases")
    .select("space_id, active, contract_files")
    .eq("id", leaseId)
    .single();

  if (!lease) {
    return { ok: false, message: "El contrato no fue encontrado." };
  }

  const { data: payments } = await supabase
    .from("payments")
    .select("receipt_path")
    .eq("lease_id", leaseId);

  // Payments are removed by the FK `on delete cascade`.
  const { error } = await supabase.from("leases").delete().eq("id", leaseId);

  if (error) {
    return { ok: false, message: "Error al eliminar el contrato." };
  }

  const adminClient = createSupabaseAdminClient();
  const contractPaths = ((lease.contract_files as string[] | null) ?? []).filter(
    (p) => p && !p.startsWith("http://") && !p.startsWith("https://")
  );
  if (contractPaths.length > 0) {
    await adminClient.storage.from("contracts").remove(contractPaths);
  }

  const receiptPaths = (payments ?? []).map((p) => p.receipt_path as string).filter(Boolean);
  if (receiptPaths.length > 0) {
    await adminClient.storage.from("receipts").remove(receiptPaths);
  }

  if (lease.active) {
    await supabase.from("spaces").update({ status: "available" }).eq("id", lease.space_id);
  }

  revalidateLeaseViews();
  return { ok: true, message: "Contrato eliminado exitosamente." };
}

export async function createModuleExpenseAction(_prevState: FormState, formData: FormData): Promise<FormState> {
  const user = await requireAdmin();
  const spaceId = String(formData.get("space_id") ?? "").trim();
  const category = String(formData.get("category") ?? "").trim();
  const amount = Number(formData.get("amount"));
  const expenseDate = String(formData.get("expense_date") ?? "").trim();
  const reason = String(formData.get("reason") ?? "").trim();
  const receiptEntry = formData.get("receipt");
  const receiptFile =
    receiptEntry instanceof File && receiptEntry.size > 0 ? receiptEntry : null;

  const validationError = validateExpenseInput({
    spaceId,
    category,
    amount,
    expenseDate,
    reason,
    receiptByteSize: receiptFile ? receiptFile.size : null,
  });
  if (validationError) return validationError;

  const supabase = user.supabase;
  const { data: space } = await supabase
    .from("spaces")
    .select("id")
    .eq("id", spaceId)
    .maybeSingle();

  if (!space) {
    return { ok: false, message: "El módulo seleccionado no fue encontrado." };
  }

  let uploadedPath: string | null = null;
  const adminClient = createSupabaseAdminClient();

  if (receiptFile) {
    const { ext: safeExt } = sanitizeStorageFileName(receiptFile.name, [
      "jpg",
      "jpeg",
      "png",
      "webp",
      "pdf",
      "heic",
      "heif",
    ]);
    uploadedPath = `${spaceId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${safeExt}`;
    const fileBuffer = Buffer.from(await receiptFile.arrayBuffer());
    const contentType = receiptFile.type || (safeExt === "pdf" ? "application/pdf" : "image/jpeg");

    const { error: uploadError } = await supabase.storage.from("expenses").upload(uploadedPath, fileBuffer, {
      contentType,
      upsert: false,
    });

    if (uploadError) {
      const { error: adminUploadError } = await adminClient.storage
        .from("expenses")
        .upload(uploadedPath, fileBuffer, {
          contentType,
          upsert: false,
        });
      if (adminUploadError) {
        return {
          ok: false,
          message: "No se pudo subir el comprobante del gasto. Intente de nuevo.",
        };
      }
    }
  }

  const { error: insertError } = await supabase.from("module_expenses").insert({
    space_id: spaceId,
    category,
    amount,
    expense_date: expenseDate,
    reason,
    receipt_path: uploadedPath,
  });

  if (insertError) {
    if (uploadedPath) {
      await adminClient.storage.from("expenses").remove([uploadedPath]);
    }
    return {
      ok: false,
      message: "Error al guardar el gasto en el sistema. Intente de nuevo.",
    };
  }

  revalidatePath("/admin/rentabilidad");
  revalidatePath("/admin");

  return {
    ok: true,
    message:
      category === "construction"
        ? "Inversión / costo de construcción registrado exitosamente."
        : "Gasto operativo registrado exitosamente.",
  };
}

export async function deleteModuleExpenseAction(_prevState: FormState, formData: FormData): Promise<FormState> {
  const user = await requireAdmin();
  const expenseId = String(formData.get("expense_id") ?? "").trim();

  if (!expenseId) {
    return { ok: false, message: "Identificador de gasto no válido." };
  }

  const supabase = user.supabase;
  const { data: expense } = await supabase
    .from("module_expenses")
    .select("id, receipt_path")
    .eq("id", expenseId)
    .maybeSingle();

  if (!expense) {
    return { ok: false, message: "El gasto no fue encontrado." };
  }

  const { error } = await supabase.from("module_expenses").delete().eq("id", expenseId);
  if (error) {
    return { ok: false, message: "Error al eliminar el gasto." };
  }

  if (expense.receipt_path) {
    const adminClient = createSupabaseAdminClient();
    await adminClient.storage.from("expenses").remove([expense.receipt_path as string]);
  }

  revalidatePath("/admin/rentabilidad");
  revalidatePath("/admin");

  return { ok: true, message: "Gasto eliminado correctamente." };
}

export async function upsertModuleFinancingAction(_prevState: FormState, formData: FormData): Promise<FormState> {
  const user = await requireAdmin();
  const spaceId = String(formData.get("space_id") ?? "").trim();
  const financingMode = String(formData.get("financing_mode") ?? "cash").trim();
  const loanAmount = financingMode === "financed" ? Number(formData.get("loan_amount")) : 0;
  const annualInterestRate = financingMode === "financed" ? Number(formData.get("annual_interest_rate")) : 0;
  const termMonths = financingMode === "financed" ? Number(formData.get("term_months")) : 0;
  const rawDownPayment = String(formData.get("down_payment") ?? "").trim();
  const downPayment =
    financingMode === "financed" && rawDownPayment !== "" ? Number(rawDownPayment) : null;
  const rawMonthlyOpEx = String(formData.get("monthly_operating_expense") ?? "").trim();
  const monthlyOperatingExpense = rawMonthlyOpEx === "" ? 0 : Number(rawMonthlyOpEx);
  const rawVacancyRate = String(formData.get("vacancy_rate_pct") ?? "").trim();
  const vacancyRatePct = rawVacancyRate === "" ? 0 : Number(rawVacancyRate);

  const validationError = validateModuleFinancingInput({
    spaceId,
    financingMode,
    loanAmount,
    annualInterestRate,
    termMonths,
    downPayment,
    monthlyOperatingExpense,
    vacancyRatePct,
  });
  if (validationError) return validationError;

  const supabase = user.supabase;
  const { data: space } = await supabase
    .from("spaces")
    .select("id")
    .eq("id", spaceId)
    .maybeSingle();

  if (!space) {
    return { ok: false, message: "El módulo seleccionado no fue encontrado." };
  }

  const { error } = await supabase.from("module_financing").upsert(
    {
      space_id: spaceId,
      financing_mode: financingMode,
      loan_amount: loanAmount,
      annual_interest_rate: annualInterestRate,
      term_months: termMonths,
      down_payment: downPayment,
      monthly_operating_expense: monthlyOperatingExpense,
      vacancy_rate_pct: vacancyRatePct,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "space_id" }
  );

  if (error) {
    return { ok: false, message: "Error al guardar la configuración financiera y operativa." };
  }

  revalidatePath("/admin/rentabilidad");
  revalidatePath("/admin");

  return {
    ok: true,
    message:
      financingMode === "financed"
        ? "Configuración financiera y operativa (préstamo) guardada correctamente."
        : "Configuración financiera y operativa (contado) guardada correctamente.",
  };
}

export async function createVacancyAction(_prevState: FormState, formData: FormData): Promise<FormState> {
  const user = await requireAdmin();
  const spaceId = String(formData.get("space_id") ?? "").trim();
  const periodMonth = Number(formData.get("period_month"));
  const periodYear = Number(formData.get("period_year"));
  const rawNote = String(formData.get("note") ?? "").trim();

  const validationError = validateVacancyInput({
    spaceId,
    periodMonth,
    periodYear,
    note: rawNote,
    source: "manual",
  });
  if (validationError) return validationError;

  const supabase = user.supabase;
  const { data: space } = await supabase
    .from("spaces")
    .select("id")
    .eq("id", spaceId)
    .maybeSingle();

  if (!space) {
    return { ok: false, message: "El módulo seleccionado no fue encontrado." };
  }

  const { data: existing } = await supabase
    .from("space_vacancies")
    .select("id")
    .eq("space_id", spaceId)
    .eq("period_year", periodYear)
    .eq("period_month", periodMonth)
    .maybeSingle();

  if (existing) {
    return {
      ok: false,
      message: `Ya existe una vacancia registrada para este módulo en ${formatPeriod({
        month: periodMonth,
        year: periodYear,
      })}.`,
    };
  }

  const { error } = await supabase.from("space_vacancies").insert({
    space_id: spaceId,
    period_month: periodMonth,
    period_year: periodYear,
    source: "manual",
    note: rawNote || null,
  });

  if (error) {
    if (error.code === "23505") {
      return {
        ok: false,
        message: `Ya existe una vacancia registrada para este módulo en ${formatPeriod({
          month: periodMonth,
          year: periodYear,
        })}.`,
      };
    }
    return { ok: false, message: "Error al registrar la vacancia. Intente de nuevo." };
  }

  revalidatePath("/admin/rentabilidad");
  revalidatePath("/admin/historial");
  revalidatePath("/admin");

  return { ok: true, message: "Mes de vacancia registrado correctamente." };
}

export async function deleteVacancyAction(_prevState: FormState, formData: FormData): Promise<FormState> {
  const user = await requireAdmin();
  const vacancyId = String(formData.get("vacancy_id") ?? "").trim();

  if (!vacancyId) {
    return { ok: false, message: "Identificador de vacancia no válido." };
  }

  const supabase = user.supabase;
  const { error } = await supabase.from("space_vacancies").delete().eq("id", vacancyId);

  if (error) {
    return { ok: false, message: "Error al eliminar el registro de vacancia." };
  }

  revalidatePath("/admin/rentabilidad");
  revalidatePath("/admin/historial");
  revalidatePath("/admin");

  return { ok: true, message: "Registro de vacancia eliminado correctamente." };
}

export async function syncVacanciesAction(): Promise<FormState> {
  const user = await requireAdmin();
  const result = await syncAutomaticVacancies({ client: user.supabase });

  if (!result.ok) {
    return {
      ok: false,
      message: "No se pudo sincronizar el registro automático de vacancias.",
    };
  }

  revalidatePath("/admin/rentabilidad");
  revalidatePath("/admin/historial");
  revalidatePath("/admin");

  if (!result.targetPeriod) {
    return {
      ok: true,
      message:
        "La evaluación automática se activa a partir del día 15 de cada mes respecto al mes anterior.",
    };
  }

  const periodLabel = formatPeriod(result.targetPeriod);
  if (result.insertedCount === 0) {
    return {
      ok: true,
      message: `Sincronización al día: no se encontraron nuevas vacancias para ${periodLabel}.`,
    };
  }

  return {
    ok: true,
    message:
      result.insertedCount === 1
        ? `Se registró 1 vacancia automática para ${periodLabel}.`
        : `Se registraron ${result.insertedCount} vacancias automáticas para ${periodLabel}.`,
  };
}

