import { ResetPasswordForm } from './reset-password-form';

export default function ResetPasswordPage({token}: {token?: string}) {
    return (
        <div className="container mx-auto px-3 sm:px-5 lg:px-6 py-12">
            <div className="max-w-md mx-auto">
                <ResetPasswordForm token={token} />
            </div>
        </div>
    );
}
