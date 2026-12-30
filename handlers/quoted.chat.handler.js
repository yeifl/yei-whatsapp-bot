export default {
    enabled: true,
    priority: 1.1,
    script: async function ({ sock }) {
        const m = this
        if (!this.contextInfo?.quotedMessage) return

        let quotedMetadata = null
        const getMetadata = () => quotedMetadata || (m.chat?.id === m.quoted.key.remoteJid ? m.__groupMetaData : null)
        this.quoted.chat = {
            id: this.quoted.key.remoteJid || this.quoted.key.participant,
            isGroup: (this.quoted.key.remoteJid || '').endsWith('@g.us'),

            async metaData() {
                if (!this.isGroup) return
                if (quotedMetadata) return quotedMetadata
                if (m.chat?.id === this.id && m.__groupMetaData) return m.__groupMetaData
                quotedMetadata = await sock.groupMetadata(this.id)
                return quotedMetadata
            },
            get size() {
                if (!this.isGroup) return
                return getMetadata()?.size || getMetadata()?.participants?.length || 0
            },
            get desc() {
                if (!this.isGroup) return
                return getMetadata()?.desc || ''
            },
            get name() {
                if (!this.isGroup) return
                return getMetadata()?.subject || ''
            },
            get created() {
                if (!this.isGroup) return
                return getMetadata()?.creation || 0
            },
            get participants() {
                if (!this.isGroup) return
                return getMetadata()?.participants || []
            },
            get owner() {
                if (!this.isGroup) return
                return getMetadata()?.owner || getMetadata()?.subjectOwner
            },
            get admins() {
                if (!this.isGroup) return
                if (!getMetadata()) return []
                const admins = this.participants.filter(o =>
                    ['admin', 'superadmin'].some(_ => _ === o.admin))
                return admins.map(v => v.jid ?? v.id) || []
            }
        }
    }
}
