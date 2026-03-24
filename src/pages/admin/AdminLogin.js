import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Shield, Smartphone, Lock } from 'lucide-react';
import { toast } from 'sonner';

const AdminLogin = () => {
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
        const savedUser = localStorage.getItem('user');
        const userData = savedUser ? JSON.parse(savedUser) : null;

        if (userData?.role === 'system_admin') {
          toast.success('Đăng nhập Admin thành công!');
          navigate('/admin');
        } else {
          toast.error('Tài khoản không có quyền Admin');
          localStorage.removeItem('token');
          localStorage.removeItem('user');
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
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 to-slate-800">
      <div className="w-full max-w-md px-4">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-sky-500/10 border border-sky-500/20 mb-4">
            <Shield className="h-8 w-8 text-sky-400" />
          </div>
          <h1 className="text-3xl font-heading font-bold text-white tracking-tight mb-2">
            HuiPro <span className="text-sky-400">Admin</span>
          </h1>
          <p className="text-slate-400">Hệ thống quản trị dành cho Admin</p>
        </div>

        <Card className="border-slate-700 bg-slate-800/50 backdrop-blur shadow-xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-heading text-white">
              <Lock className="h-5 w-5 text-sky-400" />
              Đăng nhập Admin
            </CardTitle>
            <CardDescription className="text-slate-400">
              Chỉ dành cho tài khoản System Admin
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  <Smartphone className="inline h-4 w-4 mr-1" />
                  Số điện thoại
                </label>
                <Input
                  type="tel"
                  placeholder="0123456789"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  disabled={loading}
                  required
                  className="bg-slate-700/50 border-slate-600 text-white placeholder:text-slate-500 font-mono focus:border-sky-500 focus:ring-sky-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">
                  <Lock className="inline h-4 w-4 mr-1" />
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
                  className="bg-slate-700/50 border-slate-600 text-white placeholder:text-slate-500 focus:border-sky-500 focus:ring-sky-500"
                />
              </div>

              <Button
                type="submit"
                className="w-full bg-sky-500 hover:bg-sky-600 text-white font-medium"
                disabled={loading || !phone || password.length < 6}
              >
                {loading ? 'Đang đăng nhập...' : 'Đăng nhập Admin'}
              </Button>
            </form>
          </CardContent>
        </Card>

        <p className="text-center text-xs text-slate-500 mt-4">
          Truy cập trái phép sẽ bị ghi nhận và xử lý
        </p>
      </div>
    </div>
  );
};

export default AdminLogin;
