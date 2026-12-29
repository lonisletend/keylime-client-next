<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { AlertCircle, Check, Edit, Loader2, Plus, Trash2, X } from 'lucide-vue-next'
import { toast } from 'vue-sonner'
import AdaptiveModal from '@/components/custom/AdaptiveModal.vue'
import StatusBadge from '@/components/custom/StatusBadge.vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useCategories } from '@/composables/useCategories'
import { getCategoryDotClass } from '@/constants/ui'
import {
  addCategory,
  deleteCategory,
  updateCategory,
  type Category,
} from '@/api'

interface Props {
  open: boolean
}

const props = defineProps<Props>()

const emit = defineEmits<{
  'update:open': [value: boolean]
}>()

const route = useRoute()
const router = useRouter()
const { categories, categoriesLoading, loadCategories, refreshCategories } = useCategories()

const newName = ref('')
const adding = ref(false)

const editingId = ref<number | null>(null)
const editingName = ref('')
const savingEdit = ref(false)

const deletingId = ref<number | null>(null)
const targetCatId = ref<string>('')
const deleting = ref(false)

const availableTargets = computed(() => {
  if (deletingId.value === null) return []
  return categories.value.filter((cat) => cat.id !== deletingId.value)
})

function resetTransientState() {
  newName.value = ''
  editingId.value = null
  editingName.value = ''
  deletingId.value = null
  targetCatId.value = ''
}

watch(
  () => props.open,
  async (isOpen) => {
    if (isOpen) {
      resetTransientState()
      await loadCategories(true)
    } else {
      resetTransientState()
    }
  },
)

function closeModal() {
  if (adding.value || savingEdit.value || deleting.value) return
  emit('update:open', false)
}

async function handleAdd() {
  const trimmed = newName.value.trim()
  if (!trimmed) {
    toast.error('请输入分类名称')
    return
  }
  if (trimmed.length > 32) {
    toast.error('分类名称不能超过 32 个字符')
    return
  }
  try {
    adding.value = true
    const response = await addCategory(trimmed)
    if (response && response.code === 0) {
      toast.success('分类已添加')
      newName.value = ''
      await refreshCategories()
    } else {
      toast.error(response?.message || '添加分类失败')
    }
  } catch (error) {
    console.error('添加分类失败:', error)
    toast.error('添加分类出错')
  } finally {
    adding.value = false
  }
}

function startEdit(cat: Category) {
  deletingId.value = null
  targetCatId.value = ''
  editingId.value = cat.id
  editingName.value = cat.name
}

function cancelEdit() {
  editingId.value = null
  editingName.value = ''
}

async function saveEdit(cat: Category) {
  const trimmed = editingName.value.trim()
  if (!trimmed) {
    toast.error('分类名称不能为空')
    return
  }
  if (trimmed.length > 32) {
    toast.error('分类名称不能超过 32 个字符')
    return
  }
  if (trimmed === cat.name) {
    cancelEdit()
    return
  }
  try {
    savingEdit.value = true
    const response = await updateCategory(cat.id, trimmed)
    if (response && response.code === 0) {
      toast.success('分类已更新')
      cancelEdit()
      await refreshCategories()
    } else {
      toast.error(response?.message || '更新分类失败')
    }
  } catch (error) {
    console.error('更新分类失败:', error)
    toast.error('更新分类出错')
  } finally {
    savingEdit.value = false
  }
}

function startDelete(cat: Category) {
  cancelEdit()
  deletingId.value = cat.id
  const others = categories.value.filter((item) => item.id !== cat.id)
  targetCatId.value = others.length > 0 ? String(others[0].id) : ''
}

function cancelDelete() {
  deletingId.value = null
  targetCatId.value = ''
}

async function confirmDelete(cat: Category) {
  const planCount = cat.planCount ?? 0
  let migrateToId: number | null = null
  if (planCount > 0) {
    if (availableTargets.value.length === 0) return
    if (!targetCatId.value) {
      toast.error('请选择要迁入的目标分类')
      return
    }
    migrateToId = Number(targetCatId.value)
  }

  try {
    deleting.value = true
    const response = await deleteCategory(cat.id, migrateToId)
    if (response && response.code === 0) {
      toast.success(planCount > 0 ? '计划已迁移并删除分类' : '分类已删除')
      cancelDelete()
      const wasViewingDeleted =
        route.name === 'PlanMode' && Number(route.query.categoryId) === cat.id
      await refreshCategories()
      if (wasViewingDeleted) {
        router.replace({ name: 'PlanMode' })
      }
    } else {
      toast.error(response?.message || '删除分类失败')
    }
  } catch (error) {
    console.error('删除分类失败:', error)
    toast.error('删除分类出错')
  } finally {
    deleting.value = false
  }
}
</script>

<template>
  <AdaptiveModal
    :open="props.open"
    title="管理分类"
    max-width-class="sm:max-w-md"
    @update:open="(val) => { if (!val) closeModal() }"
  >
    <div class="space-y-4 py-1">
      <!-- 顶部快速新增 -->
      <div class="flex items-center gap-2">
        <Input
          v-model="newName"
          maxlength="32"
          placeholder="输入新分类名称..."
          class="h-10 flex-1"
          :disabled="adding"
          @keyup.enter="handleAdd"
        />
        <Button
          class="h-10 px-4 flex-shrink-0 cursor-pointer"
          :disabled="adding || !newName.trim()"
          @click="handleAdd"
        >
          <Loader2 v-if="adding" class="h-4 w-4 mr-1.5 animate-spin" />
          <Plus v-else class="h-4 w-4 mr-1" />
          <span>添加</span>
        </Button>
      </div>

      <!-- 分类列表 -->
      <div v-if="categoriesLoading && categories.length === 0" class="flex items-center justify-center py-8 text-xs text-muted-foreground">
        <Loader2 class="h-4 w-4 animate-spin text-brand mr-2" />
        加载分类中...
      </div>

      <div v-else-if="categories.length === 0" class="py-8 text-center text-xs text-muted-foreground">
        暂无分类，在上方输入名称即可添加
      </div>

      <div v-else class="max-h-[52dvh] overflow-y-auto space-y-2 pr-0.5">
        <div
          v-for="cat in categories"
          :key="cat.id"
          class="rounded-xl border border-border bg-card transition-colors"
        >
          <!-- 行内重命名态 -->
          <div v-if="editingId === cat.id" class="flex items-center gap-1.5 p-2">
            <span :class="['h-2.5 w-2.5 rounded-full shrink-0 ml-1', getCategoryDotClass(cat.id)]" />
            <Input
              v-model="editingName"
              maxlength="32"
              class="h-9 flex-1 text-sm"
              :disabled="savingEdit"
              @keyup.enter="saveEdit(cat)"
              @keyup.esc="cancelEdit"
            />
            <Button
              variant="ghost"
              size="icon"
              class="h-9 w-9 text-brand hover:text-brand hover:bg-brand-soft flex-shrink-0 cursor-pointer"
              title="保存"
              :disabled="savingEdit || !editingName.trim()"
              @click="saveEdit(cat)"
            >
              <Loader2 v-if="savingEdit" class="h-4 w-4 animate-spin" />
              <Check v-else class="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              class="h-9 w-9 text-muted-foreground hover:text-foreground flex-shrink-0 cursor-pointer"
              title="取消"
              :disabled="savingEdit"
              @click="cancelEdit"
            >
              <X class="h-4 w-4" />
            </Button>
          </div>

          <!-- 常规显示态 -->
          <div v-else class="flex items-center justify-between gap-2 px-3 py-2">
            <div class="flex items-center gap-2.5 min-w-0 flex-1">
              <span :class="['h-2.5 w-2.5 rounded-full shrink-0', getCategoryDotClass(cat.id)]" />
              <span class="text-sm font-medium text-foreground truncate">{{ cat.name }}</span>
              <StatusBadge tone="slate" class="ml-auto sm:ml-0">
                {{ cat.planCount ?? 0 }} 个计划
              </StatusBadge>
            </div>

            <div class="flex items-center gap-0.5 flex-shrink-0">
              <Button
                variant="ghost"
                size="icon"
                class="h-9 w-9 text-muted-foreground hover:text-foreground cursor-pointer"
                title="重命名"
                @click="startEdit(cat)"
              >
                <Edit class="h-4 w-4" />
                <span class="sr-only">重命名</span>
              </Button>
              <Button
                variant="ghost"
                size="icon"
                class="h-9 w-9 text-muted-foreground hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                title="删除分类"
                @click="startDelete(cat)"
              >
                <Trash2 class="h-4 w-4" />
                <span class="sr-only">删除分类</span>
              </Button>
            </div>
          </div>

          <!-- 行内删除 / 迁移确认区 -->
          <div
            v-if="deletingId === cat.id"
            class="border-t border-border-subtle bg-subtle/60 px-3 py-3 space-y-2.5 rounded-b-xl"
          >
            <!-- 无关联计划 -->
            <template v-if="(cat.planCount ?? 0) === 0">
              <p class="text-xs text-foreground leading-relaxed">
                确定删除分类「{{ cat.name }}」吗？删除后不可恢复。
              </p>
              <div class="flex items-center justify-end gap-2">
                <Button variant="outline" size="sm" class="h-8 cursor-pointer" :disabled="deleting" @click="cancelDelete">
                  取消
                </Button>
                <Button variant="destructive" size="sm" class="h-8 cursor-pointer" :disabled="deleting" @click="confirmDelete(cat)">
                  {{ deleting ? '删除中...' : '确认删除' }}
                </Button>
              </div>
            </template>

            <!-- 有关联计划，但没有其他分类可迁入 -->
            <template v-else-if="availableTargets.length === 0">
              <div class="flex items-start gap-2 text-xs text-amber-600 dark:text-amber-400 leading-relaxed">
                <AlertCircle class="h-4 w-4 flex-shrink-0 mt-0.5" />
                <span>该分类下有 {{ cat.planCount }} 个计划，且没有其他可迁入的分类，请先新建一个分类后再删除。</span>
              </div>
              <div class="flex justify-end">
                <Button variant="outline" size="sm" class="h-8 cursor-pointer" @click="cancelDelete">
                  知道了
                </Button>
              </div>
            </template>

            <!-- 有关联计划，迁移并删除 -->
            <template v-else>
              <p class="text-xs text-foreground leading-relaxed">
                该分类下有 <span class="font-semibold tabular-nums">{{ cat.planCount }}</span> 个计划，请选择迁入的目标分类：
              </p>
              <Select v-model="targetCatId" :disabled="deleting">
                <SelectTrigger class="w-full h-9 bg-background cursor-pointer">
                  <SelectValue placeholder="请选择目标分类" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem
                    v-for="target in availableTargets"
                    :key="target.id"
                    :value="String(target.id)"
                  >
                    {{ target.name }}
                  </SelectItem>
                </SelectContent>
              </Select>
              <div class="flex items-center justify-end gap-2">
                <Button variant="outline" size="sm" class="h-8 cursor-pointer" :disabled="deleting" @click="cancelDelete">
                  取消
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  class="h-8 cursor-pointer"
                  :disabled="deleting || !targetCatId"
                  @click="confirmDelete(cat)"
                >
                  {{ deleting ? '迁移中...' : '迁移并删除' }}
                </Button>
              </div>
            </template>
          </div>
        </div>
      </div>
    </div>

    <template #footer>
      <Button variant="outline" class="h-10 flex-1 sm:flex-initial cursor-pointer" :disabled="adding || savingEdit || deleting" @click="closeModal">
        完成
      </Button>
    </template>
  </AdaptiveModal>
</template>
