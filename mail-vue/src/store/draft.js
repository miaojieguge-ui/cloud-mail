import {defineStore} from 'pinia'
import db from '@/db/db.js'
import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc'
dayjs.extend(utc)
import {copyComposeForm} from '@/utils/compose-draft.js'

export const userDraftStore = defineStore('draft', {
  state: () => ({refreshList: 0}),
  actions: {
    async listDrafts() {
      return db.value.draft.orderBy('createTime').reverse().toArray()
    },
    async loadDraft(draftId) {
      const database = db.value
      const [draft, record] = await Promise.all([database.draft.get(draftId), database.att.get(draftId)])
      if (!draft) return null
      return {...draft, attachments: record?.attachments || []}
    },
    async saveDraft(form) {
      const database = db.value
      const snapshot = copyComposeForm(form)
      let {draftId, attachments, ...data} = snapshot
      data.createTime = dayjs().utc().format('YYYY-MM-DD HH:mm:ss')
      data.attachmentCount = attachments.length
      await database.transaction('rw', database.draft, database.att, async () => {
        if (draftId != null && await database.draft.get(draftId)) {
          await database.draft.update(draftId, data)
        } else {
          draftId = await database.draft.add(data)
        }
        // put also repairs old drafts whose attachment record was missing.
        await database.att.put({draftId, attachments})
      })
      this.refreshList++
      return draftId
    },
    async deleteDrafts(draftIds) {
      const database = db.value
      await database.transaction('rw', database.draft, database.att, async () => {
        await database.draft.bulkDelete(draftIds)
        await database.att.bulkDelete(draftIds)
      })
      this.refreshList++
    }
  }
})
