import type {
  ComplaintCategory,
  ComplaintFormState,
  ComplaintMeta,
  ComplaintType,
} from "./data.ts";

import { serviceRequestDateError } from "../services/service-request-contract.ts";
export const reportLimits = {
  purok: 50,
  landmark: 255,
  description: 255,
  actionDesired: 255,
  registeredName: 100,
  evidenceMin: 1,
  evidenceMax: 3,
  evidenceMaxBytes: 5_000_000,
} as const;

type ReportAccountSelectorAccount = {
  id: string;
  accountNumber: string | null;
  registeredName: string;
  isDefault: boolean;
};

export function buildReportAccountSelector(
  accounts: ReportAccountSelectorAccount[],
  activeServiceAccountId: string | null,
  busy: boolean,
) {
  return {
    value: activeServiceAccountId ?? "",
    isDisabled: accounts.length <= 1 || busy,
    options: accounts.map((account) => ({
      value: account.id,
      label: `${account.accountNumber ?? "Account number unavailable"} — ${account.registeredName}${account.isDefault ? " (Default)" : ""}`,
    })),
  };
}

export function shouldReloadReportsForAccountChange(
  previousServiceAccountId: string | null,
  nextServiceAccountId: string | null,
  hasLoaded: boolean,
) {
  return hasLoaded && previousServiceAccountId !== nextServiceAccountId;
}

export const albayBounds = {
  minLatitude: 12.986185,
  maxLatitude: 13.523255,
  minLongitude: 123.280548,
  maxLongitude: 124.220096,
};

export type ReportFormErrors = Partial<
  Record<
    | "categoryId"
    | "typeId"
    | "accountNumber"
    | "municipalityCode"
    | "barangayPsgc"
    | "location"
    | "purok"
    | "landmark"
    | "categoryDescription"
    | "typeDescription"
    | "currentRegisteredName"
    | "requestedRegisteredName"
    | "desiredAction"
    | "requestedServiceDate"
    | "evidence",
    string
  >
>;

export function isWithinAlbay(latitude: number, longitude: number) {
  return (
    latitude >= albayBounds.minLatitude &&
    latitude <= albayBounds.maxLatitude &&
    longitude >= albayBounds.minLongitude &&
    longitude <= albayBounds.maxLongitude
  );
}

export function hasCurrentReportContract(meta: ComplaintMeta) {
  return (
    meta.categories.length > 0 &&
    meta.types.length > 0 &&
    meta.categories.every(
      (category) => typeof category.requiresDescription === "boolean",
    ) &&
    meta.types.every(
      (type) =>
        typeof type.requiresDescription === "boolean" &&
        typeof type.requiresKwhmTransfer === "boolean",
    )
  );
}

export function validateReportForm(
  form: ComplaintFormState,
  category: ComplaintCategory | undefined,
  type: ComplaintType | undefined,
  meta: Pick<ComplaintMeta, "barangays">,
) {
  const errors: ReportFormErrors = {};
  const categoryDescription = form.categoryDescription.trim();
  const typeDescription = form.typeDescription.trim();
  const currentRegisteredName = form.currentRegisteredName.trim();
  const requestedRegisteredName = form.requestedRegisteredName.trim();
  const barangay = meta.barangays.find(
    (item) => item.code === form.barangayPsgc,
  );

  if (!category) {
    errors.categoryId = "Select a report category.";
  } else if (!type || type.categoryId !== category.id) {
    errors.typeId = "Select a report type.";
  }
  if (!form.accountNumber.trim()) {
    errors.accountNumber = "Account number is required.";
  }
  const hasCanonicalAddress = Boolean(
    form.municipalityCode &&
    barangay &&
    barangay.municipalityCode === form.municipalityCode,
  );

  if (!form.purok.trim()) errors.purok = "Enter the purok or street of the issue.";
  else if (form.purok.length > reportLimits.purok) {
    errors.purok = `Keep this under ${reportLimits.purok} characters.`;
  }
  if (form.landmark.length > reportLimits.landmark) {
    errors.landmark = `Keep this under ${reportLimits.landmark} characters.`;
  }

  if (!form.municipalityCode) {
    errors.municipalityCode = "Report location has no matched municipality.";
  }

  if (!barangay || barangay.municipalityCode !== form.municipalityCode) {
    errors.barangayPsgc = "Report location has no matched barangay.";
  }

  if (
    form.latitude == null ||
    form.longitude == null ||
    !isWithinAlbay(form.latitude, form.longitude) ||
    !form.locationVerified ||
    !hasCanonicalAddress
  ) {
    errors.location = form.useHomeAddress
      ? "Your saved home location could not be confirmed. Choose the location on the map."
      : "Choose the location of the problem on the map.";
  }

  if (category?.requiresDescription && !categoryDescription) {
    errors.categoryDescription = "Describe the category-specific concern.";
  } else if (form.categoryDescription.length > reportLimits.description) {
    errors.categoryDescription = `Keep this to ${reportLimits.description.toLocaleString()} characters or fewer.`;
  }

  if (type?.requiresDescription && !typeDescription) {
    errors.typeDescription = "Describe the report type-specific concern.";
  } else if (form.typeDescription.length > reportLimits.description) {
    errors.typeDescription = `Keep this to ${reportLimits.description.toLocaleString()} characters or fewer.`;
  }

  if (type?.requiresKwhmTransfer) {
    if (!currentRegisteredName) {
      errors.currentRegisteredName = "Enter the current registered name.";
    }
    if (!requestedRegisteredName) {
      errors.requestedRegisteredName = "Enter the requested registered name.";
    } else if (
      currentRegisteredName.localeCompare(requestedRegisteredName, undefined, {
        sensitivity: "base",
      }) === 0
    ) {
      errors.requestedRegisteredName =
        "The requested name must differ from the current name.";
    }
  }
  if (currentRegisteredName.length > reportLimits.registeredName) {
    errors.currentRegisteredName = `Keep this to ${reportLimits.registeredName} characters or fewer.`;
  }
  if (requestedRegisteredName.length > reportLimits.registeredName) {
    errors.requestedRegisteredName = `Keep this to ${reportLimits.registeredName} characters or fewer.`;
  }
  if (form.desiredAction.length > reportLimits.actionDesired) {
    errors.desiredAction = `Keep this to ${reportLimits.actionDesired.toLocaleString()} characters or fewer.`;
  }

  const readyEvidence = form.photoUploads.filter(
    (photo) => photo.status === "ready" && photo.size != null,
  );
  if (
    readyEvidence.length < reportLimits.evidenceMin ||
    readyEvidence.length > reportLimits.evidenceMax ||
    readyEvidence.length !== form.photoUploads.length
  ) {
    errors.evidence = "A minimum of 1 photo is required for submission.";
  } else if (
    readyEvidence.some(
      (photo) =>
        (photo.size ?? reportLimits.evidenceMaxBytes + 1) >
        reportLimits.evidenceMaxBytes,
    )
  ) {
    errors.evidence = "Each prepared photo must be 5 MB or smaller.";
  }

  if (form.serviceRequestKind) {
    const dateError = serviceRequestDateError(form.requestedServiceDate ?? "");
    if (dateError) errors.requestedServiceDate = dateError;
  }
  return errors;
}

export function reportDetails(form: ComplaintFormState) {
  return {
    version: 1 as const,
    ...(form.serviceRequestKind ? { serviceRequest: { kind: form.serviceRequestKind, requestedDate: form.requestedServiceDate || null } } : {}),
    categoryDescription: form.categoryDescription.trim() || null,
    typeDescription: form.typeDescription.trim() || null,
    kwhmTransfer:
      form.currentRegisteredName.trim() || form.requestedRegisteredName.trim()
        ? {
            currentRegisteredName: form.currentRegisteredName.trim(),
            requestedRegisteredName: form.requestedRegisteredName.trim(),
          }
        : null,
  };
}

export function conditionalReportPayload(form: ComplaintFormState) {
  const details = reportDetails(form);
  return {
    categoryDescription: details.categoryDescription,
    typeDescription: details.typeDescription,
    currentRegisteredName: details.kwhmTransfer?.currentRegisteredName ?? null,
    requestedRegisteredName:
      details.kwhmTransfer?.requestedRegisteredName ?? null,
    reportDetails: details,
  };
}
