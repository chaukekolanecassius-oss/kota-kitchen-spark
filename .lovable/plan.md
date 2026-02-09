
# Order for Child Feature Implementation

This plan adds two order modes to the Order page: "Order for Myself" and "Order for Child". When ordering for a child, the cash on delivery and pickup options will be removed, and a form for school details will be displayed.

## Overview

The Order page will feature a toggle/selection at the top that determines the order mode:

1. **Order for Myself** (default) - All existing options available:
   - Cash on Delivery payment
   - Card/EFT payment
   - Pickup option
   - Delivery option (if vendor supports it)

2. **Order for Child** - Restricted options for school deliveries:
   - Only Card/EFT payment (no cash on delivery)
   - Only Delivery option (no pickup)
   - Additional form fields for school/child details

```text
+------------------------------------------+
|  Who is this order for?                   |
|  +----------------+  +------------------+ |
|  | Order for      |  | Order for        | |
|  | Myself    [x]  |  | Child       [ ]  | |
|  +----------------+  +------------------+ |
+------------------------------------------+
```

## Changes Required

### 1. Database Schema Update

**Migration: Add `child_order_info` column to orders table**

```sql
ALTER TABLE orders 
ADD COLUMN child_order_info JSONB DEFAULT NULL;

COMMENT ON COLUMN orders.child_order_info IS 
  'Stores school child order details: school_name, child_name, grade, class_name, teacher_name, collect_time';
```

The JSONB structure will store:
- `school_name` (required) - Name of the school
- `child_name` (required) - Name of the child
- `grade` (required) - Grade level (Grade R through Grade 7)
- `class_name` (optional) - Class identifier (e.g., "3A", "Blue Class")
- `teacher_name` (optional) - Teacher's name
- `collect_time` (optional) - Preferred collection/delivery time

### 2. Frontend - Order Page Updates

**File: `src/pages/Order.tsx`**

#### New State Variables
```typescript
const [orderType, setOrderType] = useState<'myself' | 'child'>('myself');
const [childInfo, setChildInfo] = useState({
  schoolName: '',
  childName: '',
  grade: '',
  className: '',
  teacherName: '',
  collectTime: '',
});
```

#### Order Type Selection UI

Add a selection card at the top of the form (before the cart summary) with two options styled as selectable cards:
- "Order for Myself" - with a user icon
- "Order for Child" - with a school/graduation cap icon

#### Conditional Logic When "Order for Child" is Selected

1. **Payment Method Section:**
   - Remove/hide the "Cash on Delivery" button
   - Auto-select "Card/EFT" as the only payment method
   - Display helper text: "School orders require card/EFT payment"

2. **Delivery Option Section:**
   - Remove the "Pickup" option
   - Auto-select "Delivery" as the delivery option
   - If vendor doesn't support delivery, show an error message

3. **Show Child Details Form:**
   - School Name input (required)
   - Child's Name input (required)
   - Grade dropdown (required) - Options: Grade R, Grade 1-7
   - Class Name input (optional)
   - Teacher's Name input (optional)
   - Collection Time input (optional) - Time picker for break/lunch delivery

#### Form Validation Updates

```typescript
const isFormValid = 
  customerInfo.name.trim() !== '' && 
  customerInfo.phone.replace(/\D/g, '').length === 9 &&
  customerInfo.deliveryOption !== '' &&
  (customerInfo.deliveryOption !== 'delivery' || customerInfo.address.trim() !== '') &&
  // Child order validation (only when orderType is 'child')
  (orderType !== 'child' || (
    childInfo.schoolName.trim() !== '' &&
    childInfo.childName.trim() !== '' &&
    childInfo.grade !== ''
  ));
```

#### Submit Order Updates

When submitting, include `child_order_info` in the request body if `orderType === 'child'`:

```typescript
child_order_info: orderType === 'child' ? {
  school_name: childInfo.schoolName,
  child_name: childInfo.childName,
  grade: childInfo.grade,
  class_name: childInfo.className || null,
  teacher_name: childInfo.teacherName || null,
  collect_time: childInfo.collectTime || null,
} : null,
```

### 3. Backend - Edge Function Update

**File: `supabase/functions/submit-order/index.ts`**

#### Update OrderRequest Interface
```typescript
interface OrderRequest {
  // ... existing fields
  child_order_info?: {
    school_name: string;
    child_name: string;
    grade: string;
    class_name?: string | null;
    teacher_name?: string | null;
    collect_time?: string | null;
  } | null;
}
```

#### Add Server-Side Validation

If `child_order_info` is provided:
- Validate `school_name`: required, max 100 characters
- Validate `child_name`: required, max 100 characters
- Validate `grade`: required, must be one of the valid grades
- Validate optional fields have max 100 character limits

#### Include in Order Insert

Add `child_order_info` to the database insert operation.

### 4. Receipt Display Update

**File: `src/components/OrderReceipt.tsx`**

#### Update Order Interface
```typescript
interface Order {
  // ... existing fields
  child_order_info?: {
    school_name: string;
    child_name: string;
    grade: string;
    class_name?: string | null;
    teacher_name?: string | null;
    collect_time?: string | null;
  } | null;
}
```

#### Add Child Order Section to Receipt

When `child_order_info` is present, display a dedicated section:

```text
+--------------------------------+
| SCHOOL DELIVERY               |
+--------------------------------+
| School: Greenwood Primary     |
| Child: John Smith             |
| Grade: Grade 3 (3A)           |
| Teacher: Mrs. Johnson         |
| Collect Time: 10:30 AM        |
+--------------------------------+
```

This section appears after Customer Details and before Order Items.

## Grade Options

The grade dropdown will include South African primary school grades:
- Grade R (Reception)
- Grade 1
- Grade 2
- Grade 3
- Grade 4
- Grade 5
- Grade 6
- Grade 7

## User Experience Flow

```text
User arrives at Order Page
          |
          v
+--------------------+
| Select Order Type  |
| [Myself] [Child]   |
+--------------------+
          |
     +----+----+
     |         |
     v         v
+--------+  +---------+
| Normal |  | Child   |
| Flow   |  | Flow    |
+--------+  +---------+
     |           |
     |           v
     |    +------------------+
     |    | Fill child form  |
     |    | (school, grade)  |
     |    +------------------+
     |           |
     |           v
     |    +------------------+
     |    | Only EFT payment |
     |    | Only Delivery    |
     |    +------------------+
     |           |
     +-----+-----+
           |
           v
    +-------------+
    | Place Order |
    +-------------+
           |
           v
    +-------------+
    | Receipt     |
    | shows child |
    | details     |
    +-------------+
```

## Implementation Order

1. **Database migration** - Add `child_order_info` JSONB column to orders table
2. **Edge function update** - Add validation and handling for child order info
3. **Order page UI** - Add order type toggle and child details form
4. **Order page logic** - Handle conditional payment/delivery options
5. **Receipt update** - Display child order details when present
6. **Testing** - Verify complete flow works correctly

## Technical Considerations

- The `child_order_info` column is nullable, so existing orders are unaffected
- When `orderType` switches from 'child' back to 'myself', the child form data is retained but not submitted
- The delivery option is automatically set to 'delivery' when 'child' is selected and cannot be changed
- If the vendor doesn't support delivery, the "Order for Child" option will show a warning message
