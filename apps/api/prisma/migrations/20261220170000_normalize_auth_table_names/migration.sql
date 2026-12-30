-- An intermediate name lets the same rename work when Windows already folds names to lowercase.
RENAME TABLE
    `Account` TO `__auth_rename_account`, `__auth_rename_account` TO `account`,
    `RoleAssignment` TO `__auth_rename_roleassignment`, `__auth_rename_roleassignment` TO `roleassignment`,
    `PermissionAssignment` TO `__auth_rename_permissionassignment`, `__auth_rename_permissionassignment` TO `permissionassignment`,
    `Session` TO `__auth_rename_session`, `__auth_rename_session` TO `session`,
    `Challenge` TO `__auth_rename_challenge`, `__auth_rename_challenge` TO `challenge`,
    `ProfilePhoto` TO `__auth_rename_profilephoto`, `__auth_rename_profilephoto` TO `profilephoto`,
    `RecoveryAttempt` TO `__auth_rename_recoveryattempt`, `__auth_rename_recoveryattempt` TO `recoveryattempt`,
    `RecoveryRequest` TO `__auth_rename_recoveryrequest`, `__auth_rename_recoveryrequest` TO `recoveryrequest`,
    `AuditEvent` TO `__auth_rename_auditevent`, `__auth_rename_auditevent` TO `auditevent`,
    `AuthPolicy` TO `__auth_rename_authpolicy`, `__auth_rename_authpolicy` TO `authpolicy`;
