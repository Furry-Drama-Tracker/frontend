import React from 'react'
import { Button } from '@arco-design/web-react'
import { useI18n } from '../contexts/I18nContext'
import { publicUrl } from '../utils/publicSite'
import { useAdminSession } from './AdminSessionContext'

// Shown when the server reports force2FASetup / forceEmailChange. The public
// site owns those blocking flows (per the split-SPA plan), so the admin sends
// the user there instead of duplicating a login/security flow.
const ForceSetupNotice = () => {
  const { t } = useI18n()
  const { reload } = useAdminSession()

  return (
    <div className="admin-ng-gate">
      <h2>{t('adminNg.forceSetupTitle')}</h2>
      <p>{t('adminNg.forceSetupDesc')}</p>
      <div className="admin-ng-gate-actions">
        <Button type="primary" href={publicUrl('/')}>
          {t('adminNg.goComplete')}
        </Button>
        <Button onClick={reload}>{t('adminNg.recheck')}</Button>
      </div>
    </div>
  )
}

export default ForceSetupNotice
