import { ref, reactive } from 'vue'

export default function useMenuForm(isEditMode = false) {
  const valid = ref(true)
  const loading = ref(false)

  // Form validation rules
  const titleRules = [
    v => !!v || 'Title is required',
    v => (v && v.length >= 3) || 'Title must be at least 3 characters',
    v => (v && v.length <= 50) || 'Title must be less than 50 characters',
  ]

  const descriptionRules = [
    v =>
      !v || v.length <= 500 || 'Description must be less than 500 characters',
  ]

  // Form data
  const ruleForm = reactive({
    title: '',
    description: '',
    active: true,
  })

  // Clear form
  const resetForm = formRef => {
    if (formRef.value) {
      formRef.value.reset()
    } else {
      ruleForm.title = ''
      ruleForm.description = ''
      ruleForm.active = true
    }
  }

  // Load existing menu data (for edit mode)
  const loadMenuData = menuData => {
    if (menuData) {
      ruleForm.title = menuData.title || menuData.name || ''
      ruleForm.description = menuData.description || menuData.desc || ''
      ruleForm.active = menuData.active !== undefined ? menuData.active : true
    }
  }

  // UI text content based on mode
  const pageTitle = isEditMode ? 'Edit Menu' : 'Create Menu'
  const pageDescription = isEditMode
    ? 'Update the menu details below'
    : 'Fill in the details below to create a new menu'
  const submitButtonText = isEditMode ? 'Update' : 'Create'

  return {
    valid,
    loading,
    ruleForm,
    titleRules,
    descriptionRules,
    resetForm,
    loadMenuData,
    pageTitle,
    pageDescription,
    submitButtonText,
  }
}
