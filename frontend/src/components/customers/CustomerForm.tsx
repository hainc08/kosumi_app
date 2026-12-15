import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm, useFieldArray } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  IconArrowDown, IconArrowUp, IconBuildingStore, IconGripVertical, IconPlus, IconTrash,
} from '@tabler/icons-react'
import {
  CUSTOMER_STATUS_LABELS,
  CUSTOMER_TYPE_LABELS,
  type Customer,
  type CustomerStatus,
  type CustomerType,
} from '@/types'
import { parseCustomerApiError, useCreateCustomer, useUpdateCustomer } from '@/api/customers'
import { useToastStore } from '@/stores/toastStore'
import { FormModal } from '@/components/ui/FormModal'
import { FormField } from '@/components/ui/FormField'
import { Button } from '@/components/ui/Button'
import {
  customerSchema, emptyCustomerForm, customerToForm, formToCreateDto, type CustomerFormShape,
} from './customerFormShape'
import './CustomerForm.css'

interface Props { open: boolean; onClose: () => void; customer?: Customer | null }
type Tab = 1 | 2

export function CustomerForm({ open, onClose, customer }: Props) {
  const [tab, setTab] = useState<Tab>(1)
  const [serverError, setServerError] = useState<string | null>(null)
  const [duplicateExisting, setDuplicateExisting] = useState<{ id: string; code: string; name: string } | null>(null)
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const createCustomer = useCreateCustomer()
  const updateCustomer = useUpdateCustomer()
  const toast = useToastStore((s) => s.show)
  const isEdit = !!customer

  const form = useForm<CustomerFormShape>({
    resolver: zodResolver(customerSchema),
    defaultValues: customer ? customerToForm(customer) : emptyCustomerForm,
  })
  const { register, handleSubmit, control, reset, setError, clearErrors, formState: { errors } } = form
  const contacts = useFieldArray({ control, name: 'contacts' })

  // Nạp lại dữ liệu mỗi lần mở form + về tab đầu (component luôn mounted).
  useEffect(() => {
    if (open) {
      reset(customer ? customerToForm(customer) : emptyCustomerForm)
      setTab(1)
      setServerError(null)
      setDuplicateExisting(null)
      setDragIndex(null)
    }
  }, [open, customer, reset])

  const taxCodeRegister = register('taxCode', {
    onChange: () => {
      if (duplicateExisting) {
        setDuplicateExisting(null)
        clearErrors('taxCode')
      }
    },
  })

  const onSubmit = handleSubmit(
    async (data) => {
      setServerError(null)
      setDuplicateExisting(null)
      const dto = formToCreateDto(data)
      try {
        if (isEdit && customer) {
          await updateCustomer.mutateAsync({ id: customer.id, dto })
          toast('✓ Đã cập nhật khách hàng')
        } else {
          await createCustomer.mutateAsync(dto)
          toast('✓ Đã thêm khách hàng mới')
        }
        onClose()
      } catch (err) {
        const apiErr = parseCustomerApiError(err)
        if (apiErr.error === 'DUPLICATE_TAX_CODE') {
          setError('taxCode', { type: 'server', message: apiErr.message })
          setDuplicateExisting(apiErr.existing ?? null)
          setTab(1)
          return
        }
        if (apiErr.error === 'CONTACT_IN_USE') {
          setServerError(apiErr.message)
          setTab(2)
          return
        }
        setServerError(apiErr.message)
      }
    },
    (invalid) => {
      // Nếu lỗi nằm ở tab khác, chuyển tab để người dùng thấy ngay ô bị lỗi.
      const hasTab1Error = Boolean(
        invalid.name || invalid.type || invalid.status || invalid.taxCode || invalid.website || invalid.address || invalid.industry || invalid.notes,
      )
      if (!hasTab1Error && invalid.contacts) setTab(2)
      else if (hasTab1Error) setTab(1)
    },
  )

  const handleDropContact = (targetIndex: number) => {
    if (dragIndex !== null && dragIndex !== targetIndex) {
      contacts.move(dragIndex, targetIndex)
    }
    setDragIndex(null)
  }

  const saving = createCustomer.isPending || updateCustomer.isPending
  const tabClass = (t: Tab) => `cust-tab ${tab === t ? 'cust-tab--active' : ''}`

  return (
    <FormModal
      open={open} onClose={onClose} size="lg"
      title={isEdit ? 'Sửa khách hàng' : 'Thêm khách hàng'}
      icon={<IconBuildingStore size={18} />}
      footer={
        <>
          <Button type="button" onClick={onClose}>Hủy</Button>
          <Button type="button" variant="primary" onClick={onSubmit} disabled={saving}>
            {saving ? 'Đang lưu...' : 'Lưu'}
          </Button>
        </>
      }
    >
      <div className="cust-tabs">
        <button type="button" className={tabClass(1)} onClick={() => setTab(1)}>Thông tin chung</button>
        <button type="button" className={tabClass(2)} onClick={() => setTab(2)}>Người liên hệ ({contacts.fields.length})</button>
      </div>

      {serverError && (
        <div className="cust-alert" role="alert">
          {serverError}
        </div>
      )}

      <form onSubmit={onSubmit}>
        {/* Tab 1 */}
        <div className={tab === 1 ? 'cust-panel' : 'cust-panel--hidden'}>
          <div className="form-grid">
            <FormField label="Tên khách hàng / Công ty" required error={errors.name?.message}>
              <input placeholder="VD: Công ty CP ..." {...register('name')} />
            </FormField>
            <FormField label="Loại khách hàng" required>
              <select {...register('type')}>
                {(Object.keys(CUSTOMER_TYPE_LABELS) as CustomerType[]).map((k) => (
                  <option key={k} value={k}>{CUSTOMER_TYPE_LABELS[k]}</option>
                ))}
              </select>
            </FormField>
            {!isEdit && (
              <FormField label="Trạng thái">
                <select {...register('status')}>
                  {(Object.keys(CUSTOMER_STATUS_LABELS) as CustomerStatus[]).map((k) => (
                    <option key={k} value={k}>{CUSTOMER_STATUS_LABELS[k]}</option>
                  ))}
                </select>
              </FormField>
            )}
            <FormField label="Mã số thuế" error={errors.taxCode?.message}>
              <input inputMode="numeric" placeholder="VD: 0301234567" {...taxCodeRegister} />
              {duplicateExisting && (
                <Link
                  to={`/customers/${duplicateExisting.id}`}
                  className="cust-dup-link"
                  onClick={onClose}
                >
                  Mở {duplicateExisting.code} - {duplicateExisting.name}
                </Link>
              )}
            </FormField>
            <FormField label="Website">
              <input placeholder="VD: company.vn" {...register('website')} />
            </FormField>
            <FormField label="Ngành nghề KD chính">
              <input placeholder="VD: Xây dựng, Cơ khí chính xác, kết cấu thép..." {...register('industry')} />
            </FormField>
          </div>
          <FormField label="Địa chỉ trụ sở">
            <input placeholder="Số nhà, đường, quận/huyện, tỉnh/thành" {...register('address')} />
          </FormField>
          <FormField label="Ghi chú">
            <textarea {...register('notes')} />
          </FormField>
        </div>

        {/* Tab 2 */}
        <div className={tab === 2 ? 'cust-panel' : 'cust-panel--hidden'}>
          <p className="cust-contact-hint">
            Kéo thả hoặc dùng nút lên/xuống để sắp xếp thứ tự. Dòng đầu tiên là <strong>Liên hệ chính</strong>.
          </p>
          {typeof errors.contacts?.message === 'string' && <p className="cust-err">{errors.contacts.message}</p>}
          {contacts.fields.map((field, i) => (
            <div
              key={field.id}
              className={`cust-contact ${dragIndex === i ? 'cust-contact--dragging' : ''}`}
              draggable={contacts.fields.length > 1}
              onDragStart={() => setDragIndex(i)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleDropContact(i)}
              onDragEnd={() => setDragIndex(null)}
            >
              <div className="cust-contact__head">
                <div className="cust-contact__title">
                  {contacts.fields.length > 1 && (
                    <span className="cust-contact__grip" title="Kéo để đổi thứ tự" aria-hidden="true">
                      <IconGripVertical size={14} />
                    </span>
                  )}
                  <span className="cust-contact__idx">{i === 0 ? 'Liên hệ 1' : `Liên hệ ${i + 1}`}</span>
                  {i === 0 && <span className="cust-contact__primary">Liên hệ chính</span>}
                </div>
                <div className="cust-contact__actions">
                  {contacts.fields.length > 1 && (
                    <>
                      <button
                        type="button"
                        className="cust-contact__move"
                        disabled={i === 0}
                        onClick={() => contacts.move(i, i - 1)}
                        aria-label="Đưa lên"
                        title="Đưa lên"
                      >
                        <IconArrowUp size={14} />
                      </button>
                      <button
                        type="button"
                        className="cust-contact__move"
                        disabled={i === contacts.fields.length - 1}
                        onClick={() => contacts.move(i, i + 1)}
                        aria-label="Đưa xuống"
                        title="Đưa xuống"
                      >
                        <IconArrowDown size={14} />
                      </button>
                      <button
                        type="button"
                        className="cust-contact__del"
                        onClick={() => contacts.remove(i)}
                        aria-label="Xóa người liên hệ"
                        title="Xóa người liên hệ"
                      >
                        <IconTrash size={15} />
                      </button>
                    </>
                  )}
                </div>
              </div>
              <div className="form-grid">
                <FormField label="Họ tên" required error={errors.contacts?.[i]?.fullName?.message}>
                  <input {...register(`contacts.${i}.fullName` as const)} />
                </FormField>
                <FormField label="Chức vụ">
                  <input {...register(`contacts.${i}.title` as const)} />
                </FormField>
                <FormField label="Số điện thoại" error={errors.contacts?.[i]?.phone?.message}>
                  <input inputMode="tel" placeholder="VD: 0903 111 222" {...register(`contacts.${i}.phone` as const)} />
                </FormField>
                <FormField label="Email" error={errors.contacts?.[i]?.email?.message}>
                  <input type="email" placeholder="VD: ten@company.vn" {...register(`contacts.${i}.email` as const)} />
                </FormField>
              </div>
            </div>
          ))}
          <Button type="button" size="sm" icon={<IconPlus size={14} />}
            onClick={() => contacts.append({ fullName: '', title: '', phone: '', email: '' })}>
            Thêm người liên hệ
          </Button>
        </div>
      </form>
    </FormModal>
  )
}
