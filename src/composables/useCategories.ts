import { ref } from 'vue'
import { getCategoryList, type Category } from '@/api'

const categories = ref<Category[]>([])
const categoriesLoading = ref(false)
const loaded = ref(false)

let pendingPromise: Promise<Category[]> | null = null

export function useCategories() {
  async function loadCategories(force = false): Promise<Category[]> {
    if (loaded.value && !force) {
      return categories.value
    }
    if (pendingPromise && !force) {
      return pendingPromise
    }

    categoriesLoading.value = true
    pendingPromise = getCategoryList()
      .then((response) => {
        if (response && response.code === 0 && response.data) {
          categories.value = response.data
          loaded.value = true
        } else {
          categories.value = []
        }
        return categories.value
      })
      .catch((error) => {
        console.error('获取分类数据出错:', error)
        categories.value = []
        return categories.value
      })
      .finally(() => {
        categoriesLoading.value = false
        pendingPromise = null
      })

    return pendingPromise
  }

  function resetCategories() {
    categories.value = []
    loaded.value = false
    categoriesLoading.value = false
    pendingPromise = null
  }

  return {
    categories,
    categoriesLoading,
    loaded,
    loadCategories,
    resetCategories,
  }
}
