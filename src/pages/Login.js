import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Smartphone, Lock } from 'lucide-react';
import { toast } from 'sonner';

const Login = () => {
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const result = await login(phone, password);
      if (result.success) {
        toast.success('Đăng nhập thành công!');
        const savedUser = localStorage.getItem('user');
        const userData = savedUser ? JSON.parse(savedUser) : null;

        if (userData?.role === 'system_admin') {
          navigate('/admin');
        } else {
          navigate('/dashboard');
        }
      } else {
        toast.error(result.error || 'Đăng nhập thất bại');
      }
    } catch (error) {
      console.error('Error:', error);
      toast.error('Đăng nhập thất bại');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="w-full max-w-md px-4">
        {/* Logo */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-heading font-bold text-slate-900 tracking-tight mb-2">
            HuiManager <span className="text-sky-500">Pro</span>
          </h1>
          <p className="text-slate-600">Hệ thống quản lý hụi chuyên nghiệp</p>
        </div>

        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-heading">
              <Smartphone className="h-5 w-5 text-sky-500" />
              Đăng nhập
            </CardTitle>
            <CardDescription>
              Nhập số điện thoại và mật khẩu để tiếp tục
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Số điện thoại
                </label>
                <Input
                  type="tel"
                  placeholder="0123456789"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  disabled={loading}
                  required
                  data-testid="login-phone-input"
                  className="font-mono"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Mật khẩu
                </label>
                <Input
                  type="password"
                  placeholder="••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                  required
                  minLength={6}
                  data-testid="login-password-input"
                />
                <p className="text-xs text-slate-500 mt-1">
                  Mật khẩu mặc định: <span className="font-mono font-bold">123456</span>
                </p>
              </div>

              <Button
                type="submit"
                className="w-full bg-sky-500 hover:bg-sky-600"
                disabled={loading || !phone || password.length < 6}
                data-testid="login-submit-button"
              >
                {loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
              </Button>
            </form>

            <div className="mt-4 p-3 bg-sky-50 rounded-lg border border-sky-200">
              <p className="text-xs text-sky-900 font-medium mb-1">Demo Account:</p>
              <p className="text-xs text-sky-700">
                SĐT: <span className="font-mono">0987654321</span><br />
                Password: <span className="font-mono">123456</span>
              </p>
            </div>
          </CardContent>
        </Card>

        <p className="text-center text-xs text-slate-500 mt-4">
          Bằng cách đăng nhập, bạn đồng ý với điều khoản sử dụng
        </p>
      </div>
    </div>
  );
};

export default Login;
