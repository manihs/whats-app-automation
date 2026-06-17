export default function SettingsPage() {
  return (
    <div className="p-6 max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-1">Settings</h1>
      <p className="text-sm text-gray-500 mb-6">Configure your WhatsApp Business API credentials</p>

      <div className="card p-5 space-y-5">
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 text-sm text-amber-800">
          <p className="font-semibold mb-1">Configuration via environment variables</p>
          <p>Set these values in your <code className="bg-amber-100 px-1 rounded">.env</code> file (copy from <code className="bg-amber-100 px-1 rounded">.env.example</code>):</p>
        </div>

        {[
          {
            key: 'DATABASE_URL',
            desc: 'PostgreSQL connection string',
            example: 'postgresql://user:pass@localhost:5432/whatsapp_bulk',
          },
          {
            key: 'WHATSAPP_ACCESS_TOKEN',
            desc: 'Permanent access token from Meta Business Manager',
            example: 'EAAxxxxxx...',
          },
          {
            key: 'WHATSAPP_PHONE_NUMBER_ID',
            desc: 'Phone Number ID from WhatsApp Dev Console',
            example: '123456789012345',
          },
          {
            key: 'WHATSAPP_BUSINESS_ACCOUNT_ID',
            desc: 'WhatsApp Business Account (WABA) ID',
            example: '987654321098765',
          },
          {
            key: 'WHATSAPP_WEBHOOK_VERIFY_TOKEN',
            desc: 'Custom token for Meta webhook verification',
            example: 'my_secret_token_123',
          },
        ].map(({ key, desc, example }) => (
          <div key={key} className="border border-gray-200 rounded-lg p-4">
            <code className="text-sm font-semibold text-green-700">{key}</code>
            <p className="text-sm text-gray-600 mt-0.5">{desc}</p>
            <p className="text-xs text-gray-400 mt-1">Example: <code className="bg-gray-100 px-1 rounded">{example}</code></p>
          </div>
        ))}

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm text-blue-800">
          <p className="font-semibold mb-2">Meta WhatsApp API Setup Guide</p>
          <ol className="list-decimal list-inside space-y-1 text-blue-700">
            <li>Go to <a href="https://developers.facebook.com" target="_blank" rel="noopener noreferrer" className="underline">developers.facebook.com</a> and create an App</li>
            <li>Add the <strong>WhatsApp</strong> product to your app</li>
            <li>Get your Phone Number ID and Access Token from the WhatsApp Dev Console</li>
            <li>Register a webhook URL: <code className="bg-blue-100 px-1 rounded">YOUR_DOMAIN/api/webhooks/whatsapp</code></li>
            <li>Subscribe to <code className="bg-blue-100 px-1 rounded">messages</code> webhook field</li>
            <li>Create and get approval for message templates in the Business Manager</li>
          </ol>
        </div>
      </div>
    </div>
  );
}
