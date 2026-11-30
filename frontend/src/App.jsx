import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Link, useNavigate } from 'react-router-dom';
import { api } from './api';
import 'bootstrap/dist/css/bootstrap.min.css';

function Login({ setAuth }) {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const navigate = useNavigate();

    const handleLogin = async (e) => {
        e.preventDefault();
        try {
            const res = await api.post('/login', { email, password });
            localStorage.setItem('token', res.data.token);
            localStorage.setItem('role', res.data.role);
            setAuth({ role: res.data.role });
            navigate('/');
        } catch (err) { alert('Ошибка входа'); }
    };

    return (
        <div className="container mt-5" style={{ maxWidth: '400px' }}>
            <h2>Вход в систему</h2>
            <form onSubmit={handleLogin}>
                <input className="form-control mb-2" type="email" placeholder="Email (admin@mail.ru)" onChange={e => setEmail(e.target.value)} required />
                <input className="form-control mb-2" type="password" placeholder="Пароль (123456)" onChange={e => setPassword(e.target.value)} required />
                <button className="btn btn-primary w-100" type="submit">Войти</button>
            </form>
            <p className="mt-3">Нет аккаунта? <Link to="/register">Регистрация</Link></p>
        </div>
    );
}

function Register() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const navigate = useNavigate();

    const handleRegister = async (e) => {
        e.preventDefault();
        try {
            await api.post('/register', { email, password });
            alert('Успешно! Теперь войдите.');
            navigate('/login');
        } catch (err) { alert('Ошибка регистрации'); }
    };

    return (
        <div className="container mt-5" style={{ maxWidth: '400px' }}>
            <h2>Регистрация клиента</h2>
            <form onSubmit={handleRegister}>
                <input className="form-control mb-2" type="email" placeholder="Email" onChange={e => setEmail(e.target.value)} required />
                <input className="form-control mb-2" type="password" placeholder="Пароль" onChange={e => setPassword(e.target.value)} required />
                <button className="btn btn-success w-100" type="submit">Зарегистрироваться</button>
            </form>
            <p className="mt-3">Есть аккаунт? <Link to="/login">Войти</Link></p>
        </div>
    );
}

function Dashboard({ auth }) {
    const [orders, setOrders] = useState([]);
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const navigate = useNavigate();

    useEffect(() => {
        if (!auth.role) return navigate('/login');
        fetchOrders();
    }, [auth]);

    const fetchOrders = async () => {
        const res = await api.get('/orders');
        setOrders(res.data);
    };

    const createOrder = async (e) => {
        e.preventDefault();
        await api.post('/orders', { title, description });
        setTitle(''); setDescription('');
        fetchOrders();
    };

    const updateStatus = async (id, status) => {
        await api.put(`/orders/${id}`, { status });
        fetchOrders();
    };

    const deleteOrder = async (id) => {
        if(window.confirm('Удалить заказ?')) {
            await api.delete(`/orders/${id}`);
            fetchOrders();
        }
    };

    const logout = () => {
        localStorage.clear();
        window.location.reload();
    };

    return (
        <div className="container mt-4">
            <div className="d-flex justify-content-between align-items-center mb-4">
                <h2>Панель заказов (Строительная компания)</h2>
                <div>
                    <span className="me-3 badge bg-info text-dark">Роль: {auth.role}</span>
                    <button className="btn btn-outline-danger" onClick={logout}>Выйти</button>
                </div>
            </div>

            {auth.role === 'admin' && (
                <form onSubmit={createOrder} className="card p-3 mb-4">
                    <h4>Добавить заказ</h4>
                    <input className="form-control mb-2" placeholder="Название объекта (напр. Коттедж)" value={title} onChange={e => setTitle(e.target.value)} required />
                    <input className="form-control mb-2" placeholder="Описание работ" value={description} onChange={e => setDescription(e.target.value)} required />
                    <button className="btn btn-primary" type="submit">Создать</button>
                </form>
            )}

            <table className="table table-bordered">
                <thead>
                    <tr>
                        <th>ID</th><th>Объект</th><th>Описание</th><th>Статус</th><th>Действия</th>
                    </tr>
                </thead>
                <tbody>
                    {orders.map(o => (
                        <tr key={o.id}>
                            <td>{o.id}</td>
                            <td>{o.title}</td>
                            <td>{o.description}</td>
                            <td><span className="badge bg-secondary">{o.status}</span></td>
                            <td>
                                {auth.role === 'admin' && (
                                    <>
                                        <select className="form-select form-select-sm d-inline-block w-auto me-2" value={o.status} onChange={(e) => updateStatus(o.id, e.target.value)}>
                                            <option value="new">Новый</option>
                                            <option value="in_progress">В работе</option>
                                            <option value="completed">Завершен</option>
                                        </select>
                                        <button className="btn btn-sm btn-danger" onClick={() => deleteOrder(o.id)}>Удалить</button>
                                    </>
                                )}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

export default function App() {
    const [auth, setAuth] = useState({ role: localStorage.getItem('role') });
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/login" element={<Login setAuth={setAuth} />} />
                <Route path="/register" element={<Register setAuth={setAuth} />} />
                <Route path="/" element={<Dashboard auth={auth} />} />
            </Routes>
        </BrowserRouter>
    );
}
