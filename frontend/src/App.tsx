import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { API_URL, fetchWithAuth } from "./api";

function App() {
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [isLogin, setIsLogin] = useState(true);

  if (!token) {
    return <AuthScreen isLogin={isLogin} setIsLogin={setIsLogin} setToken={setToken} />;
  }

  return <Dashboard setToken={setToken} />;
}

// --- Auth Component ---
function AuthScreen({ isLogin, setIsLogin, setToken }: any) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [orgName, setOrgName] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const endpoint = isLogin ? "/auth/login" : "/signup";
    
    let body = {};
    if (isLogin) {
      body = { email, password };
    } else {
      if (password !== confirmPassword) {
        setError("Passwords do not match"); return;
      }
      body = { email, password, confirm_password: confirmPassword, org_name: orgName };
    }

    try {
      const resp = await fetch(`${API_URL}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.detail || "Error occurred");
      localStorage.setItem("token", data.access_token);
      setToken(data.access_token);
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>{isLogin ? "Login" : "Sign Up"}</CardTitle>
          <CardDescription>Welcome to DBOps Studio</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <div className="space-y-2">
                <Label htmlFor="orgName">Organization Name</Label>
                <Input id="orgName" required value={orgName} onChange={e => setOrgName(e.target.value)} />
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" required value={email} onChange={e => setEmail(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" required value={password} onChange={e => setPassword(e.target.value)} />
            </div>
            {!isLogin && (
              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirm Password</Label>
                <Input id="confirmPassword" type="password" required value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} />
              </div>
            )}
            {error && <p className="text-red-500 text-sm">{error}</p>}
            <Button type="submit" className="w-full">{isLogin ? "Login" : "Sign Up"}</Button>
          </form>
        </CardContent>
        <CardFooter className="justify-center">
          <Button variant="link" onClick={() => setIsLogin(!isLogin)}>
            {isLogin ? "Need an account? Sign up" : "Already have an account? Login"}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}

// --- Dashboard Component ---
function Dashboard({ setToken }: any) {
  const [connections, setConnections] = useState<any[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  // Test Modal states
  const [testResultModalOpen, setTestResultModalOpen] = useState(false);
  const [testResult, setTestResult] = useState<{success: boolean, message: string} | null>(null);
  const [isTesting, setIsTesting] = useState<number | null>(null);

  // Form states
  const [name, setName] = useState("");
  const [host, setHost] = useState("");
  const [port, setPort] = useState("3306");
  const [dbUser, setDbUser] = useState("");
  const [dbPass, setDbPass] = useState("");
  const [dbName, setDbName] = useState("");

  const loadConnections = async () => {
    const res = await fetchWithAuth("/connections");
    if (res.ok) setConnections(await res.json());
  };

  useEffect(() => { loadConnections(); }, []);

  const handleAddConnection = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name, host, port: parseInt(port), db_user: dbUser, password: dbPass, database_name: dbName || null
    };
    const res = await fetchWithAuth("/connections", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    if (res.ok) {
        setIsDialogOpen(false);
        setDbPass(""); // Clear sensitive
        loadConnections();
    } else {
        alert("Failed to create connection");
    }
  };

  const testConnection = async (id: number) => {
    setIsTesting(id);
    try {
      const res = await fetchWithAuth(`/connections/${id}/test`, { method: "POST" });
      const data = await res.json();
      if (data.status === "success") {
          setTestResult({ success: true, message: data.message || "Connection established successfully to database." });
      } else {
          setTestResult({ success: false, message: data.message || data.detail || "Database connection rejected or timed out." });
      }
    } catch (err: any) {
      setTestResult({ success: false, message: err.message || "Network request to the server failed entirely." });
    }
    setIsTesting(null);
    setTestResultModalOpen(true);
  };

  const logout = () => {
    localStorage.removeItem("token");
    setToken(null);
  }

  return (
    <div className="min-h-screen bg-background text-foreground p-8 space-y-8">
      <div className="flex justify-between items-center max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold">DBOps Studio</h1>
        <Button variant="outline" onClick={logout}>Logout</Button>
      </div>
      
      <Card className="max-w-4xl mx-auto">
        <CardHeader className="flex flex-row justify-between items-center">
          <div>
            <CardTitle>Database Connections</CardTitle>
            <CardDescription>Manage your connected databases.</CardDescription>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger>
              <Button>Add Connection</Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Add New Connection</DialogTitle>
                <DialogDescription>
                  Enter the credentials to connect to your database.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleAddConnection} className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Connection Name</Label>
                  <Input id="name" placeholder="e.g. Production DB" required value={name} onChange={e=>setName(e.target.value)} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="host">Host</Label>
                    <Input id="host" placeholder="127.0.0.1" required value={host} onChange={e=>setHost(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="port">Port</Label>
                    <Input id="port" type="number" placeholder="3306" required value={port} onChange={e=>setPort(e.target.value)} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="dbUser">Username</Label>
                    <Input id="dbUser" placeholder="root" required value={dbUser} onChange={e=>setDbUser(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="dbPass">Password</Label>
                    <Input id="dbPass" type="password" required value={dbPass} onChange={e=>setDbPass(e.target.value)} />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="dbName">Database Name</Label>
                  <Input id="dbName" placeholder="(Optional)" value={dbName} onChange={e=>setDbName(e.target.value)} />
                </div>
                <DialogFooter className="pt-4 mt-4">
                  <Button type="submit" className="w-full">Save Connection</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Host</TableHead>
                <TableHead>Port</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {connections.map((c) => (
                <TableRow key={c.id}>
                  <TableCell className="font-medium">{c.name}</TableCell>
                  <TableCell>{c.host}</TableCell>
                  <TableCell>{c.port}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="secondary" size="sm" onClick={() => testConnection(c.id)} disabled={isTesting === c.id}>
                      {isTesting === c.id ? "Testing..." : "Test"}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {connections.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-6 text-muted-foreground">No connections yet.</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={testResultModalOpen} onOpenChange={setTestResultModalOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>{testResult?.success ? "Connection Successful" : "Connection Failed"}</DialogTitle>
            <DialogDescription>
              {testResult?.success ? "The database is reachable and credentials are valid." : "We encountered an error while attempting to connect to the database."}
            </DialogDescription>
          </DialogHeader>
          <div className={`p-4 rounded-md border text-sm overflow-x-auto whitespace-pre-wrap ${testResult?.success ? "bg-green-500/10 text-green-600 border-green-500/20" : "bg-destructive/10 text-destructive border-destructive/20 font-mono"}`}>
            {testResult?.message}
          </div>
          <DialogFooter>
            <Button variant={testResult?.success ? "default" : "secondary"} onClick={() => setTestResultModalOpen(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default App;
