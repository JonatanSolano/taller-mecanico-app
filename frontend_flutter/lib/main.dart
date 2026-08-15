import 'dart:convert';

import 'package:fl_chart/fl_chart.dart';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'package:intl/intl.dart';

void main() {
  runApp(const TallerApp());
}

class TallerApp extends StatelessWidget {
  const TallerApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Taller Mecanico',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(seedColor: const Color(0xFF1F6F78)),
        useMaterial3: true,
        scaffoldBackgroundColor: const Color(0xFFF7F8FA),
        cardTheme: const CardThemeData(
          elevation: 0,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.all(Radius.circular(8)),
            side: BorderSide(color: Color(0xFFE2E6EA)),
          ),
        ),
      ),
      home: const LoginPage(),
    );
  }
}

class ApiClient {
  ApiClient({required this.baseUrl});

  final String baseUrl;
  String? token;

  Map<String, String> get headers => {
        'Content-Type': 'application/json',
        if (token != null) 'Authorization': 'Bearer $token',
      };

  Future<Map<String, dynamic>> login(String user, String password) async {
    final response = await http.post(
      Uri.parse('$baseUrl/api/auth/login'),
      headers: headers,
      body: jsonEncode({'usernameOrEmail': user, 'password': password}),
    );
    final body = jsonDecode(response.body) as Map<String, dynamic>;
    if (response.statusCode >= 400) throw Exception(body['message'] ?? 'Error');
    token = body['token'] as String?;
    return body;
  }

  Future<dynamic> get(String path) async {
    final response = await http.get(Uri.parse('$baseUrl$path'), headers: headers);
    final body = jsonDecode(response.body);
    if (response.statusCode >= 400) throw Exception(body['message'] ?? 'Error');
    return body;
  }
}

final api = ApiClient(
  baseUrl: const String.fromEnvironment('API_URL', defaultValue: 'http://localhost:4000'),
);

class LoginPage extends StatefulWidget {
  const LoginPage({super.key});

  @override
  State<LoginPage> createState() => _LoginPageState();
}

class _LoginPageState extends State<LoginPage> {
  final userController = TextEditingController(text: 'admin');
  final passwordController = TextEditingController(text: 'Admin12345');
  bool loading = false;
  String? error;

  Future<void> submit() async {
    setState(() {
      loading = true;
      error = null;
    });
    try {
      final session = await api.login(userController.text.trim(), passwordController.text);
      if (!mounted) return;
      Navigator.of(context).pushReplacement(
        MaterialPageRoute(builder: (_) => ShellPage(session: session)),
      );
    } catch (e) {
      setState(() => error = e.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) setState(() => loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 420),
          child: Card(
            child: Padding(
              padding: const EdgeInsets.all(24),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const Text('Taller Mecanico Central', style: TextStyle(fontSize: 26, fontWeight: FontWeight.w700)),
                  const SizedBox(height: 8),
                  const Text('Administracion operativa, inventario y facturacion'),
                  const SizedBox(height: 24),
                  TextField(
                    controller: userController,
                    decoration: const InputDecoration(labelText: 'Usuario o correo', prefixIcon: Icon(Icons.person_outline)),
                  ),
                  const SizedBox(height: 12),
                  TextField(
                    controller: passwordController,
                    obscureText: true,
                    decoration: const InputDecoration(labelText: 'Contrasena', prefixIcon: Icon(Icons.lock_outline)),
                    onSubmitted: (_) => submit(),
                  ),
                  if (error != null) ...[
                    const SizedBox(height: 12),
                    Text(error!, style: TextStyle(color: Theme.of(context).colorScheme.error)),
                  ],
                  const SizedBox(height: 20),
                  FilledButton.icon(
                    onPressed: loading ? null : submit,
                    icon: loading
                        ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2))
                        : const Icon(Icons.login),
                    label: const Text('Entrar'),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class ShellPage extends StatefulWidget {
  const ShellPage({super.key, required this.session});

  final Map<String, dynamic> session;

  @override
  State<ShellPage> createState() => _ShellPageState();
}

class _ShellPageState extends State<ShellPage> {
  int selected = 0;

  final destinations = const [
    NavigationRailDestination(icon: Icon(Icons.dashboard_outlined), selectedIcon: Icon(Icons.dashboard), label: Text('Panel')),
    NavigationRailDestination(icon: Icon(Icons.people_outline), selectedIcon: Icon(Icons.people), label: Text('Clientes')),
    NavigationRailDestination(icon: Icon(Icons.directions_car_outlined), selectedIcon: Icon(Icons.directions_car), label: Text('Vehiculos')),
    NavigationRailDestination(icon: Icon(Icons.assignment_outlined), selectedIcon: Icon(Icons.assignment), label: Text('Ordenes')),
    NavigationRailDestination(icon: Icon(Icons.inventory_2_outlined), selectedIcon: Icon(Icons.inventory_2), label: Text('Inventario')),
    NavigationRailDestination(icon: Icon(Icons.receipt_long_outlined), selectedIcon: Icon(Icons.receipt_long), label: Text('Facturas')),
    NavigationRailDestination(icon: Icon(Icons.bar_chart_outlined), selectedIcon: Icon(Icons.bar_chart), label: Text('Reportes')),
  ];

  @override
  Widget build(BuildContext context) {
    final pages = [
      const DashboardPage(),
      const DataListPage(title: 'Clientes', path: '/api/customers', columns: ['full_name', 'identification', 'phone', 'email']),
      const DataListPage(title: 'Vehiculos', path: '/api/vehicles', columns: ['plate_number', 'customer_name', 'brand_name', 'model_name']),
      const DataListPage(title: 'Ordenes de trabajo', path: '/api/work-orders', columns: ['order_number', 'customer_name', 'plate_number', 'status']),
      const DataListPage(title: 'Inventario', path: '/api/products', columns: ['code', 'name', 'current_stock', 'sale_price']),
      const DataListPage(title: 'Facturas', path: '/api/invoices', columns: ['invoice_number', 'customer_name', 'total', 'status']),
      const ReportsPage(),
    ];

    return Scaffold(
      body: Row(
        children: [
          NavigationRail(
            selectedIndex: selected,
            onDestinationSelected: (index) => setState(() => selected = index),
            labelType: NavigationRailLabelType.all,
            leading: const Padding(
              padding: EdgeInsets.only(top: 16, bottom: 24),
              child: Icon(Icons.build_circle, size: 34),
            ),
            destinations: destinations,
          ),
          const VerticalDivider(width: 1),
          Expanded(
            child: Column(
              children: [
                AppBar(
                  title: Text(destinations[selected].label is Text ? (destinations[selected].label as Text).data ?? '' : ''),
                  actions: [
                    Padding(
                      padding: const EdgeInsets.only(right: 16),
                      child: Center(child: Text((widget.session['user']?['username'] ?? '').toString())),
                    ),
                  ],
                ),
                Expanded(child: pages[selected]),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class DashboardPage extends StatelessWidget {
  const DashboardPage({super.key});

  @override
  Widget build(BuildContext context) {
    return FutureBuilder(
      future: api.get('/api/dashboard'),
      builder: (context, snapshot) {
        if (!snapshot.hasData) return const Center(child: CircularProgressIndicator());
        final data = snapshot.data as Map<String, dynamic>;
        final cards = [
          Metric('Vehiculos en taller', data['vehicles_in_shop']),
          Metric('Ordenes pendientes', data['pending_work_orders']),
          Metric('Ordenes atrasadas', data['delayed_work_orders']),
          Metric('Citas hoy', data['appointments_today']),
          Metric('Ventas hoy', money(data['sales_today'])),
          Metric('Ingreso mensual', money(data['month_income'])),
          Metric('Stock minimo', data['low_stock_products']),
          Metric('Facturas pendientes', data['pending_invoices']),
        ];
        return ListView(
          padding: const EdgeInsets.all(24),
          children: [
            Wrap(
              spacing: 16,
              runSpacing: 16,
              children: cards.map((metric) => MetricCard(metric: metric)).toList(),
            ),
            const SizedBox(height: 24),
            const SizedBox(height: 320, child: SalesChart()),
          ],
        );
      },
    );
  }
}

class Metric {
  Metric(this.label, this.value);
  final String label;
  final Object? value;
}

class MetricCard extends StatelessWidget {
  const MetricCard({super.key, required this.metric});
  final Metric metric;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: 230,
      child: Card(
        child: Padding(
          padding: const EdgeInsets.all(18),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(metric.label, style: Theme.of(context).textTheme.labelLarge),
              const SizedBox(height: 12),
              Text('${metric.value}', style: const TextStyle(fontSize: 26, fontWeight: FontWeight.w700)),
            ],
          ),
        ),
      ),
    );
  }
}

class DataListPage extends StatelessWidget {
  const DataListPage({super.key, required this.title, required this.path, required this.columns});

  final String title;
  final String path;
  final List<String> columns;

  @override
  Widget build(BuildContext context) {
    return FutureBuilder(
      future: api.get(path),
      builder: (context, snapshot) {
        if (snapshot.hasError) return Center(child: Text(snapshot.error.toString()));
        if (!snapshot.hasData) return const Center(child: CircularProgressIndicator());
        final rows = (snapshot.data as List).cast<Map<String, dynamic>>();
        return Padding(
          padding: const EdgeInsets.all(24),
          child: Card(
            child: SingleChildScrollView(
              padding: const EdgeInsets.all(16),
              child: DataTable(
                columns: columns.map((name) => DataColumn(label: Text(labelFor(name)))).toList(),
                rows: rows.map((row) {
                  return DataRow(
                    cells: columns.map((name) => DataCell(Text(formatCell(row[name])))).toList(),
                  );
                }).toList(),
              ),
            ),
          ),
        );
      },
    );
  }
}

class ReportsPage extends StatelessWidget {
  const ReportsPage({super.key});

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.all(24),
      children: const [
        SizedBox(height: 320, child: SalesChart()),
        SizedBox(height: 16),
        DataListPage(title: 'Productos con poca existencia', path: '/api/reports/low-stock', columns: ['code', 'name', 'current_stock', 'min_stock']),
        SizedBox(height: 16),
        DataListPage(title: 'Ordenes por estado', path: '/api/reports/work-orders-by-status', columns: ['status', 'total']),
      ],
    );
  }
}

class SalesChart extends StatelessWidget {
  const SalesChart({super.key});

  @override
  Widget build(BuildContext context) {
    return FutureBuilder(
      future: api.get('/api/reports/sales-by-period'),
      builder: (context, snapshot) {
        if (!snapshot.hasData) return const Card(child: Center(child: CircularProgressIndicator()));
        final rows = (snapshot.data as List).cast<Map<String, dynamic>>();
        final spots = <FlSpot>[];
        for (var i = 0; i < rows.length; i++) {
          spots.add(FlSpot(i.toDouble(), double.tryParse('${rows[i]['total']}') ?? 0));
        }
        return Card(
          child: Padding(
            padding: const EdgeInsets.all(18),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text('Ventas por periodo', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700)),
                const SizedBox(height: 16),
                Expanded(
                  child: LineChart(
                    LineChartData(
                      gridData: const FlGridData(show: true),
                      titlesData: const FlTitlesData(leftTitles: AxisTitles(sideTitles: SideTitles(showTitles: true, reservedSize: 52))),
                      borderData: FlBorderData(show: false),
                      lineBarsData: [
                        LineChartBarData(
                          spots: spots,
                          color: Theme.of(context).colorScheme.primary,
                          barWidth: 3,
                          dotData: const FlDotData(show: false),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }
}

String labelFor(String key) {
  const labels = {
    'full_name': 'Nombre',
    'identification': 'Identificacion',
    'phone': 'Telefono',
    'email': 'Correo',
    'plate_number': 'Placa',
    'customer_name': 'Cliente',
    'brand_name': 'Marca',
    'model_name': 'Modelo',
    'order_number': 'Orden',
    'status': 'Estado',
    'code': 'Codigo',
    'name': 'Nombre',
    'current_stock': 'Existencia',
    'sale_price': 'Precio venta',
    'invoice_number': 'Factura',
    'total': 'Total',
    'min_stock': 'Minimo',
  };
  return labels[key] ?? key;
}

String formatCell(Object? value) {
  if (value == null) return '';
  if (value is num) return value.toStringAsFixed(value % 1 == 0 ? 0 : 2);
  return value.toString();
}

String money(Object? value) {
  final number = double.tryParse('$value') ?? 0;
  return NumberFormat.currency(symbol: 'CRC ', decimalDigits: 0).format(number);
}
