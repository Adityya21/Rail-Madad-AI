import React, { useState } from 'react';
import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  IconButton,
  Box,
  Avatar,
  Menu,
  MenuItem,
  Badge,
  Drawer,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Divider,
  useTheme,
  useMediaQuery,
  Container,
} from '@mui/material';
import {
  Menu as MenuIcon,
  Home,
  Dashboard,
  Add,
  List as ListIcon,
  AdminPanelSettings,
  Notifications,
  AccountCircle,
  Logout,
  Train,
  Close,
} from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate, useLocation } from 'react-router-dom';

const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  const [anchorEl, setAnchorEl] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleProfileMenuOpen = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = () => {
    logout();
    handleMenuClose();
    navigate('/');
  };

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const navigationItems = [
    { text: 'Home', icon: <Home />, path: '/', public: true },
    { text: 'Dashboard', icon: <Dashboard />, path: '/dashboard', auth: true },
    { text: 'New Complaint', icon: <Add />, path: '/complaint/new', auth: true },
    { text: 'My Complaints', icon: <ListIcon />, path: '/complaints', auth: true },
  ];

  const adminItems = [
    { text: 'Admin Panel', icon: <AdminPanelSettings />, path: '/admin', admin: true },
  ];

  const handleNavigation = (path) => {
    navigate(path);
    setMobileOpen(false);
  };

  const isActivePath = (path) => {
    if (path === '/') {
      return location.pathname === '/';
    }
    return location.pathname.startsWith(path);
  };

  // Mobile drawer content
  const drawerContent = (
    <Box sx={{ width: 280, pt: 2 }}>
      <Box sx={{ px: 3, pb: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
          <Train color="primary" sx={{ mr: 1, fontSize: 28 }} />
          <Typography variant="h6" component="div" color="primary" fontWeight={600}>
            Rail Madad
          </Typography>
        </Box>
        {isAuthenticated && user && (
          <Box sx={{ display: 'flex', alignItems: 'center', p: 2, bgcolor: 'grey.50', borderRadius: 2 }}>
            <Avatar sx={{ bgcolor: 'primary.main', mr: 2, width: 40, height: 40 }}>
              {user.name?.charAt(0)?.toUpperCase()}
            </Avatar>
            <Box>
              <Typography variant="subtitle2" fontWeight={500}>
                {user.name}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {user.email}
              </Typography>
            </Box>
          </Box>
        )}
      </Box>

      <Divider />

      <List sx={{ px: 2 }}>
        {navigationItems.map((item) => {
          if (item.auth && !isAuthenticated) return null;
          
          return (
            <ListItem
              key={item.text}
              button
              onClick={() => handleNavigation(item.path)}
              sx={{
                borderRadius: 2,
                mb: 0.5,
                backgroundColor: isActivePath(item.path) ? 'primary.main' : 'transparent',
                color: isActivePath(item.path) ? 'white' : 'text.primary',
                '&:hover': {
                  backgroundColor: isActivePath(item.path) ? 'primary.dark' : 'grey.100',
                },
              }}
            >
              <ListItemIcon 
                sx={{ 
                  color: isActivePath(item.path) ? 'white' : 'text.primary',
                  minWidth: 40,
                }}
              >
                {item.icon}
              </ListItemIcon>
              <ListItemText 
                primary={item.text}
                primaryTypographyProps={{
                  fontWeight: isActivePath(item.path) ? 600 : 400,
                }}
              />
            </ListItem>
          );
        })}

        {isAuthenticated && user?.role === 'admin' && (
          <>
            <Divider sx={{ my: 2 }} />
            {adminItems.map((item) => (
              <ListItem
                key={item.text}
                button
                onClick={() => handleNavigation(item.path)}
                sx={{
                  borderRadius: 2,
                  mb: 0.5,
                  backgroundColor: isActivePath(item.path) ? 'primary.main' : 'transparent',
                  color: isActivePath(item.path) ? 'white' : 'text.primary',
                  '&:hover': {
                    backgroundColor: isActivePath(item.path) ? 'primary.dark' : 'grey.100',
                  },
                }}
              >
                <ListItemIcon 
                  sx={{ 
                    color: isActivePath(item.path) ? 'white' : 'text.primary',
                    minWidth: 40,
                  }}
                >
                  {item.icon}
                </ListItemIcon>
                <ListItemText 
                  primary={item.text}
                  primaryTypographyProps={{
                    fontWeight: isActivePath(item.path) ? 600 : 400,
                  }}
                />
              </ListItem>
            ))}
          </>
        )}
      </List>

      {isAuthenticated && (
        <>
          <Divider sx={{ mt: 2 }} />
          <Box sx={{ p: 2 }}>
            <Button
              fullWidth
              variant="outlined"
              onClick={handleLogout}
              startIcon={<Logout />}
              sx={{ borderRadius: 2 }}
            >
              Logout
            </Button>
          </Box>
        </>
      )}
    </Box>
  );

  return (
    <>
      <AppBar position="sticky" elevation={0}>
        <Container maxWidth="lg">
          <Toolbar sx={{ px: { xs: 0 } }}>
            {/* Mobile menu button */}
            {isMobile && (
              <IconButton
                color="inherit"
                aria-label="open drawer"
                edge="start"
                onClick={handleDrawerToggle}
                sx={{ mr: 2, color: 'text.primary' }}
              >
                <MenuIcon />
              </IconButton>
            )}

            {/* Logo */}
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                cursor: 'pointer',
                flexGrow: isMobile ? 1 : 0,
              }}
              onClick={() => navigate('/')}
            >
              <Train color="primary" sx={{ mr: 1, fontSize: { xs: 24, md: 28 } }} />
              <Typography
                variant="h6"
                component="div"
                color="primary"
                fontWeight={600}
                sx={{ display: { xs: 'block' } }}
              >
                Rail Madad
              </Typography>
            </Box>

            {/* Desktop Navigation */}
            {!isMobile && (
              <Box sx={{ flexGrow: 1, display: 'flex', ml: 4 }}>
                {navigationItems.map((item) => {
                  if (item.auth && !isAuthenticated) return null;
                  
                  return (
                    <Button
                      key={item.text}
                      onClick={() => handleNavigation(item.path)}
                      sx={{
                        mx: 0.5,
                        color: isActivePath(item.path) ? 'primary.main' : 'text.primary',
                        fontWeight: isActivePath(item.path) ? 600 : 400,
                        borderRadius: 2,
                        px: 2,
                        '&:hover': {
                          backgroundColor: 'grey.100',
                        },
                      }}
                      startIcon={item.icon}
                    >
                      {item.text}
                    </Button>
                  );
                })}

                {isAuthenticated && user?.role === 'admin' && (
                  <Button
                    onClick={() => handleNavigation('/admin')}
                    sx={{
                      mx: 0.5,
                      color: isActivePath('/admin') ? 'primary.main' : 'text.primary',
                      fontWeight: isActivePath('/admin') ? 600 : 400,
                      borderRadius: 2,
                      px: 2,
                      '&:hover': {
                        backgroundColor: 'grey.100',
                      },
                    }}
                    startIcon={<AdminPanelSettings />}
                  >
                    Admin
                  </Button>
                )}
              </Box>
            )}

            {/* Right side actions */}
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              {/* Notifications */}
              {isAuthenticated && (
                <IconButton 
                  color="inherit" 
                  sx={{ mr: 1, color: 'text.primary' }}
                >
                  <Badge badgeContent={2} color="error">
                    <Notifications />
                  </Badge>
                </IconButton>
              )}

              {/* User menu or login button */}
              {isAuthenticated && user ? (
                <>
                  <IconButton
                    onClick={handleProfileMenuOpen}
                    sx={{ p: 0 }}
                    aria-label="account menu"
                  >
                    <Avatar sx={{ bgcolor: 'primary.main', width: 40, height: 40 }}>
                      {user.name?.charAt(0)?.toUpperCase()}
                    </Avatar>
                  </IconButton>
                  
                  <Menu
                    anchorEl={anchorEl}
                    open={Boolean(anchorEl)}
                    onClose={handleMenuClose}
                    onClick={handleMenuClose}
                    PaperProps={{
                      elevation: 3,
                      sx: {
                        overflow: 'visible',
                        filter: 'drop-shadow(0px 2px 8px rgba(0,0,0,0.15))',
                        mt: 1.5,
                        minWidth: 200,
                        '&:before': {
                          content: '""',
                          display: 'block',
                          position: 'absolute',
                          top: 0,
                          right: 14,
                          width: 10,
                          height: 10,
                          bgcolor: 'background.paper',
                          transform: 'translateY(-50%) rotate(45deg)',
                          zIndex: 0,
                        },
                      },
                    }}
                    transformOrigin={{ horizontal: 'right', vertical: 'top' }}
                    anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
                  >
                    <Box sx={{ px: 2, py: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}>
                      <Typography variant="subtitle2" fontWeight={500}>
                        {user.name}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {user.email}
                      </Typography>
                    </Box>
                    
                    <MenuItem onClick={() => navigate('/dashboard')}>
                      <AccountCircle fontSize="small" sx={{ mr: 1 }} />
                      Profile
                    </MenuItem>
                    
                    <MenuItem onClick={handleLogout}>
                      <Logout fontSize="small" sx={{ mr: 1 }} />
                      Logout
                    </MenuItem>
                  </Menu>
                </>
              ) : (
                <Box sx={{ display: 'flex', gap: 1 }}>
                  <Button
                    variant="outlined"
                    onClick={() => navigate('/login')}
                    sx={{ display: { xs: 'none', sm: 'flex' } }}
                  >
                    Login
                  </Button>
                  <Button
                    variant="contained"
                    onClick={() => navigate('/register')}
                    sx={{ display: { xs: 'none', sm: 'flex' } }}
                  >
                    Sign Up
                  </Button>
                  {/* Mobile login button */}
                  <IconButton
                    onClick={() => navigate('/login')}
                    sx={{ display: { xs: 'flex', sm: 'none' }, color: 'text.primary' }}
                  >
                    <AccountCircle />
                  </IconButton>
                </Box>
              )}
            </Box>
          </Toolbar>
        </Container>
      </AppBar>

      {/* Mobile Drawer */}
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={handleDrawerToggle}
        ModalProps={{
          keepMounted: true,
        }}
        sx={{
          display: { xs: 'block', md: 'none' },
          '& .MuiDrawer-paper': {
            boxSizing: 'border-box',
            width: 280,
          },
        }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', p: 1 }}>
          <IconButton onClick={handleDrawerToggle}>
            <Close />
          </IconButton>
        </Box>
        {drawerContent}
      </Drawer>
    </>
  );
};

export default Navbar;
