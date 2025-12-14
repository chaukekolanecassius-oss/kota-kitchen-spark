// Demo store configuration
// The "Demo" vendor is used for demonstration purposes only

export const DEMO_VENDOR_ID = 'c3a4b316-33a3-4eae-9224-0d1b4af43a11';

export const isDemoVendor = (vendorId: string | null | undefined): boolean => {
  return vendorId === DEMO_VENDOR_ID;
};

export const DEMO_ORDER_MESSAGE = "This was a demo order. No real order was placed.";
